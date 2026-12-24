'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LogOut,
  Package,
  Heart,
  User,
  MapPin,
  Settings,
  RefreshCw,
  AlertCircle,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useStore } from '@/context/StoreContext';
import { SAMPLE_PRODUCTS } from '@/data/products';
import { ProductCard } from '@/components/products/ProductCard';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { formatINR } from '@/lib/utils/format';
import type { Order } from '@/types/ecommerce';

type TabId = 'overview' | 'orders' | 'wishlist' | 'addresses' | 'settings';

export default function AccountPage() {
  const router = useRouter();
  const { wishlist } = useStore();
  const [tab, setTab] = useState<TabId>('overview');
  const [authConfigured, setAuthConfigured] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('Guest');
  const [userMobile, setUserMobile] = useState<string>('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setOrdersError('');

    try {
      const supabase = createClient();
      if (!supabase) {
        setAuthConfigured(false);
        setUserEmail(null);
      } else {
        setAuthConfigured(true);
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          setUserEmail(user.email ?? null);
          setUserName(
            (user.user_metadata?.full_name as string) ||
              user.email?.split('@')[0] ||
              'LUMISOLE Member'
          );
          setUserMobile((user.user_metadata?.mobile as string) || '');
        } else {
          setUserEmail(null);
        }
      }

      const res = await fetch('/api/orders', { cache: 'no-store' });
      if (res.status === 401) {
        setOrders([]);
      } else if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setOrdersError(errData.error || 'Unable to load orders right now.');
      } else {
        const data = await res.json();
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      }
    } catch {
      setOrdersError('Network error while loading your account. Please retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  const handleLogout = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push('/login');
    router.refresh();
  };

  const wishlistedProducts = SAMPLE_PRODUCTS.filter((p) => wishlist.includes(p.id));

  return (
    <div className="min-h-screen bg-[#F5F1E9] py-12 lg:py-16">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        {/* Account Header */}
        <div className="bg-[#FFFFFF] border border-[#E6DED1] p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <BrandLogo variant="emblem" />
            <div>
              <p className="text-[11px] tracking-[0.22em] uppercase text-[#C3A36B] font-semibold">
                Customer Account
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#44372D] mt-0.5">
                {userEmail ? userName : 'Welcome to LUMISOLE'}
              </h1>
              <p className="text-xs text-[#8B8175] mt-1">
                {userEmail
                  ? userEmail
                  : authConfigured
                  ? 'Sign in to access your orders, saved addresses, and profile.'
                  : 'Supabase Auth is not yet configured. Wishlist items are saved locally.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {userEmail ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-[var(--radius-button)] border border-[#44372D] text-xs tracking-[0.16em] uppercase text-[#44372D] hover:bg-[#44372D] hover:text-[#F5F1E9] transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            ) : (
              <>
                <Link
                  href="/register"
                  className="px-5 py-3 rounded-[var(--radius-button)] border border-[#44372D] text-[#44372D] text-xs tracking-[0.16em] uppercase hover:bg-[#EAE3D8] transition-colors"
                >
                  Create Account
                </Link>
                <Link
                  href="/login"
                  className="px-6 py-3 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.16em] uppercase hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#E6DED1] pb-4">
          {[
            { id: 'overview', label: 'Overview', icon: User },
            { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
            { id: 'wishlist', label: `Wishlist (${wishlistedProducts.length})`, icon: Heart },
            { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
            { id: 'settings', label: 'Settings', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as TabId)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase border transition-colors ${
                  tab === item.id
                    ? 'bg-[#44372D] text-[#F5F1E9] border-[#44372D] font-semibold'
                    : 'bg-[#FFFFFF] text-[#44372D] border-[#E6DED1] hover:border-[#C3A36B]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Overview Tab */}
        {tab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#FFFFFF] border border-[#E6DED1] p-7 space-y-2">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#8B8175]">Orders</p>
              <p className="font-serif text-4xl text-[#44372D]">{orders.length}</p>
              <button
                type="button"
                onClick={() => setTab('orders')}
                className="text-xs uppercase tracking-wider text-[#C3A36B] hover:text-[#44372D]"
              >
                View History →
              </button>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E6DED1] p-7 space-y-2">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#8B8175]">Saved Wishlist</p>
              <p className="font-serif text-4xl text-[#44372D]">{wishlistedProducts.length}</p>
              <button
                type="button"
                onClick={() => setTab('wishlist')}
                className="text-xs uppercase tracking-wider text-[#C3A36B] hover:text-[#44372D]"
              >
                View Wishlist →
              </button>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E6DED1] p-7 space-y-2">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#8B8175]">Profile Status</p>
              <p className="font-serif text-2xl text-[#44372D] pt-1">
                {userEmail ? 'Verified Session' : 'Guest'}
              </p>
              <p className="text-xs text-[#8B8175]">
                {userMobile || 'Add contact details in Settings.'}
              </p>
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {(tab === 'orders' || tab === 'overview') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-3xl text-[#44372D]">My Orders</h2>
              <button
                type="button"
                onClick={loadAccount}
                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#8B8175] hover:text-[#44372D]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {loading ? (
              <div className="space-y-3" aria-busy="true" aria-label="Loading orders">
                {[0, 1].map((i) => (
                  <div
                    key={i}
                    className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="skeleton h-3 w-32 rounded-[4px]" />
                      <div className="skeleton h-4 w-48 rounded-[4px]" />
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="skeleton h-7 w-24 rounded-[5px]" />
                      <div className="skeleton h-5 w-16 rounded-[4px]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : ordersError ? (
              <div className="bg-[#FFFFFF] border border-[#9E3B33]/30 p-8 text-center space-y-4">
                <AlertCircle className="w-7 h-7 text-[#9E3B33] mx-auto" />
                <p className="text-sm text-[#9E3B33]">{ordersError}</p>
                <button
                  type="button"
                  onClick={loadAccount}
                  className="px-6 py-2.5 bg-[#44372D] text-[#F5F1E9] text-xs uppercase tracking-[0.16em]"
                >
                  Retry
                </button>
              </div>
            ) : orders.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#E6DED1] p-10 text-center space-y-3">
                <p className="font-serif text-2xl text-[#44372D]">No orders placed yet</p>
                <p className="text-sm text-[#8B8175]">
                  Once you confirm an order, tracking details and receipts appear here.
                </p>
                <Link
                  href="/shop"
                  className="inline-block mt-2 px-6 py-3 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.16em] uppercase"
                >
                  Explore Footwear
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-[#FFFFFF] border border-[#E6DED1] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs tracking-[0.16em] uppercase text-[#C3A36B] font-semibold">
                        {order.orderNumber}
                      </p>
                      <p className="text-sm text-[#44372D] mt-1">
                        {order.items?.length ?? 0} item(s) · {order.paymentMethod?.toUpperCase()}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="px-3 py-1 bg-[#F5F1E9] border border-[#E6DED1] text-xs uppercase tracking-wider text-[#44372D]">
                        {order.orderStatus}
                      </span>
                      <span className="font-medium text-[#44372D]">
                        {formatINR(order.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="text-xs uppercase tracking-wider text-[#44372D] underline hover:text-[#C3A36B]"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Wishlist Tab */}
        <section
          id="wishlist"
          className={`space-y-5 ${tab !== 'wishlist' && tab !== 'overview' ? 'hidden' : ''}`}
        >
          <h2 className="font-serif text-3xl text-[#44372D] border-b border-[#E6DED1] pb-3">
            Wishlist ({wishlistedProducts.length})
          </h2>

          {wishlistedProducts.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#E6DED1] p-10 text-center space-y-3">
              <p className="font-serif text-2xl text-[#44372D]">Your wishlist is empty</p>
              <p className="text-sm text-[#8B8175]">
                Tap the heart icon on any silhouette to save it for later.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {wishlistedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>

        {/* Addresses Tab */}
        {tab === 'addresses' && (
          <div className="bg-[#FFFFFF] border border-[#E6DED1] p-8 space-y-3">
            <h2 className="font-serif text-2xl text-[#44372D]">Saved Addresses</h2>
            <p className="text-sm text-[#8B8175]">
              {userEmail
                ? 'No saved delivery addresses yet. Addresses entered during checkout will be associated with your account.'
                : 'Sign in with a verified LUMISOLE account to save delivery addresses.'}
            </p>
          </div>
        )}

        {/* Settings Tab */}
        {tab === 'settings' && (
          <div className="bg-[#FFFFFF] border border-[#E6DED1] p-8 space-y-4 max-w-xl">
            <h2 className="font-serif text-2xl text-[#44372D]">Account Settings</h2>
            <div className="space-y-2 text-sm text-[#8B8175]">
              <p>
                <strong className="text-[#44372D]">Name:</strong> {userName}
              </p>
              <p>
                <strong className="text-[#44372D]">Email:</strong> {userEmail ?? 'Not signed in'}
              </p>
              <p>
                <strong className="text-[#44372D]">Password:</strong>{' '}
                <Link href="/forgot-password" className="underline text-[#44372D]">
                  Reset password
                </Link>
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#44372D]/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-modal)] max-w-lg w-full p-7 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E6DED1] pb-4">
              <div>
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#C3A36B] font-semibold">
                  Order Details
                </p>
                <h3 className="font-serif text-2xl text-[#44372D]">
                  {selectedOrder.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close"
                className="p-1 text-[#8B8175] hover:text-[#44372D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-[#8B8175]">
              <p>
                <strong className="text-[#44372D]">Status:</strong> {selectedOrder.orderStatus}
              </p>
              <p>
                <strong className="text-[#44372D]">Payment:</strong>{' '}
                {selectedOrder.paymentMethod.toUpperCase()} ({selectedOrder.paymentStatus})
              </p>
              {selectedOrder.shippingAddress && (
                <p>
                  <strong className="text-[#44372D]">Ship To:</strong>{' '}
                  {selectedOrder.shippingAddress.houseFlat}, {selectedOrder.shippingAddress.street},{' '}
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} –{' '}
                  {selectedOrder.shippingAddress.pinCode}
                </p>
              )}
            </div>

            {/* Order Status Timeline */}
            {selectedOrder.orderStatus !== 'Cancelled' ? (
              <div className="pt-2 space-y-2">
                <p className="text-[10px] tracking-[0.18em] uppercase text-[#8B8175] font-semibold">
                  Fulfillment Progress
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['Confirmed', 'Processing', 'In Transit', 'Delivered'] as const).map(
                    (step, idx) => {
                      const orderFlow = [
                        'Pending',
                        'Confirmed',
                        'Processing',
                        'Processed',
                        'In Transit',
                        'Shipped',
                        'Delivered',
                      ];
                      const currentIdx = orderFlow.indexOf(selectedOrder.orderStatus);
                      const stepIdx = orderFlow.indexOf(step);
                      const reached = currentIdx >= stepIdx;
                      return (
                        <div key={step} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              reached ? 'bg-[#C3A36B]' : 'bg-[#E6DED1]'
                            }`}
                          />
                          <p
                            className={`text-[9px] uppercase tracking-wider ${
                              reached ? 'text-[#44372D] font-semibold' : 'text-[#8B8175]'
                            } ${idx === 3 ? 'text-right' : ''}`}
                          >
                            {step}
                          </p>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            ) : (
              <div className="p-2.5 rounded-[6px] bg-[#9E3B33]/10 text-xs text-[#9E3B33]">
                This order has been cancelled.
              </div>
            )}

            <div className="border-t border-[#E6DED1] pt-4 space-y-2 text-sm">
              {selectedOrder.items?.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span className="text-[#44372D]">
                    {item.productName} ({item.size}) × {item.quantity}
                  </span>
                  <span className="font-medium">
                    {formatINR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between font-semibold text-[#44372D] pt-3 border-t border-[#E6DED1]">
                <span>Total</span>
                <span>{formatINR(selectedOrder.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
