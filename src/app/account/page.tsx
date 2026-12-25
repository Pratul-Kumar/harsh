'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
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
  ArrowRight,
  ShoppingBag,
  ShieldCheck,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useStore } from '@/context/StoreContext';
import { SAMPLE_PRODUCTS } from '@/data/products';
import { ProductCard } from '@/components/products/ProductCard';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { formatINR } from '@/lib/utils/format';
import {
  CANCELLATION_REASONS,
  getCancellationBlockMessage,
  isOrderCancellable,
} from '@/lib/orders/lifecycle';
import type { Order } from '@/types/ecommerce';

type TabId = 'overview' | 'orders' | 'wishlist' | 'addresses' | 'settings';

const STATUS_BADGE_STYLES: Record<string, string> = {
  Pending: 'bg-[#F5F1E9] text-[#8B8175] border-[#E6DED1]',
  Confirmed: 'bg-[#EAE3D8]/70 text-[#44372D] border-[#C3A36B]/50',
  Processing: 'bg-[#C3A36B]/15 text-[#44372D] border-[#C3A36B]',
  Processed: 'bg-[#C3A36B]/20 text-[#44372D] border-[#C3A36B]',
  'In Transit': 'bg-[#44372D]/10 text-[#44372D] border-[#44372D]/30',
  Shipped: 'bg-[#44372D]/12 text-[#44372D] border-[#44372D]/40',
  Delivered: 'bg-[#44372D] text-[#F5F1E9] border-[#44372D]',
  Cancelled: 'bg-[#9E3B33]/10 text-[#9E3B33] border-[#9E3B33]/30',
};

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
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelReason, setCancelReason] = useState<string>(CANCELLATION_REASONS[0]);
  const [cancelCustomReason, setCancelCustomReason] = useState('');
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelFeedback, setCancelFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleCancelOrder = async (order: Order) => {
    const finalReason =
      cancelReason === 'Other'
        ? cancelCustomReason.trim() || 'Other'
        : cancelReason;
    setCancelBusy(true);
    setCancelFeedback(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: finalReason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCancelFeedback({
          type: 'error',
          text: data.error || 'Unable to cancel this order.',
        });
        return;
      }
      setShowCancelConfirm(false);
      setCancelCustomReason('');
      setCancelFeedback({
        type: 'success',
        text: data.alreadyCancelled
          ? 'This order was already cancelled.'
          : 'Order cancelled and reserved stock has been restored.',
      });
      if (data.order) {
        setSelectedOrder(data.order);
      }
      await loadAccount();
    } catch {
      setCancelFeedback({
        type: 'error',
        text: 'Network error while cancelling order.',
      });
    } finally {
      setCancelBusy(false);
    }
  };

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setOrdersError('');

    try {
      const supabase = createClient();

      // Run auth check and orders fetch in parallel for faster loading
      const [authRes, ordersRes] = await Promise.all([
        supabase ? supabase.auth.getUser() : Promise.resolve(null),
        fetch('/api/orders', { cache: 'no-store' }),
      ]);

      if (!supabase) {
        setAuthConfigured(false);
        setUserEmail(null);
      } else {
        setAuthConfigured(true);
        const user = authRes?.data?.user;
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

      if (ordersRes.status === 401) {
        setOrders([]);
      } else if (!ordersRes.ok) {
        const errData = await ordersRes.json().catch(() => ({}));
        setOrdersError(errData.error || 'Unable to load orders right now.');
      } else {
        const data = await ordersRes.json();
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
  const recentOrders = tab === 'overview' ? orders.slice(0, 3) : orders;

  const totalSpent = orders
    .filter((o) => o.orderStatus !== 'Cancelled')
    .reduce((sum, o) => sum + (o.totalAmount ?? 0), 0);

  return (
    <div className="min-h-screen bg-[#F5F1E9] py-10 lg:py-14">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 space-y-7">
        {/* Refined Editorial Account Header */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-editorial)] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-[0_6px_28px_rgba(68,55,45,0.04)]"
        >
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="p-1 rounded-full border border-[#E6DED1] bg-[#F5F1E9]/60 shrink-0">
              <BrandLogo variant="emblem" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
                {userEmail ? 'LUMISOLE Private Account' : 'Customer Account'}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#44372D] leading-tight truncate">
                {userEmail ? userName : 'Welcome to LUMISOLE'}
              </h1>
              <p className="text-xs text-[#8B8175] mt-1 truncate">
                {userEmail
                  ? `${userEmail}${userMobile ? ` · ${userMobile}` : ''}`
                  : authConfigured
                  ? 'Sign in to track orders, manage addresses, and sync your wishlist.'
                  : 'Wishlist items are saved locally in this browser.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] bg-[#F5F1E9] border border-[#E6DED1] text-[11px] tracking-[0.16em] uppercase font-medium text-[#44372D] hover:border-[#C3A36B] transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#C3A36B]" strokeWidth={1.6} />
              Shop
            </Link>
            {userEmail ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] border border-[#44372D] text-[11px] tracking-[0.16em] uppercase font-medium text-[#44372D] hover:bg-[#44372D] hover:text-[#F5F1E9] transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.6} />
                Sign Out
              </button>
            ) : (
              <>
                <Link
                  href="/register"
                  className="px-5 py-2.5 rounded-[var(--radius-button)] border border-[#44372D] text-[#44372D] text-[11px] tracking-[0.16em] uppercase font-medium hover:bg-[#EAE3D8] transition-colors"
                >
                  Create Account
                </Link>
                <Link
                  href="/login"
                  className="px-5 py-2.5 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-[11px] tracking-[0.16em] uppercase font-semibold hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </motion.div>

        {/* Soft-Corner Pill Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'overview', label: 'Overview', icon: User },
            { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
            { id: 'wishlist', label: `Wishlist (${wishlistedProducts.length})`, icon: Heart },
            { id: 'addresses', label: 'Addresses', icon: MapPin },
            { id: 'settings', label: 'Settings', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as TabId)}
                className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-button)] text-[11px] tracking-[0.15em] uppercase border transition-all duration-200 ${
                  active
                    ? 'bg-[#44372D] text-[#F5F1E9] border-[#44372D] font-semibold shadow-[0_4px_14px_rgba(68,55,45,0.14)]'
                    : 'bg-[#FFFFFF] text-[#8B8175] border-[#E6DED1] hover:border-[#C3A36B] hover:text-[#44372D]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={1.6} />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW: Compact Stats + Recent Orders Preview */}
        {tab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className="text-left group bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-6 transition-all duration-300 hover:border-[#C3A36B] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(68,55,45,0.06)] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] tracking-[0.2em] uppercase text-[#8B8175] font-semibold">
                  Total Orders
                </span>
                <span className="w-9 h-9 rounded-[8px] bg-[#F5F1E9] flex items-center justify-center text-[#C3A36B]">
                  <Package className="w-4 h-4" strokeWidth={1.5} />
                </span>
              </div>
              <p className="font-serif text-4xl text-[#44372D]">
                {loading ? '—' : orders.length}
              </p>
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#C3A36B] group-hover:text-[#44372D] font-medium">
                {totalSpent > 0 ? `${formatINR(totalSpent)} spent` : 'View history'}
                <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab('wishlist')}
              className="text-left group bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-6 transition-all duration-300 hover:border-[#C3A36B] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(68,55,45,0.06)] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] tracking-[0.2em] uppercase text-[#8B8175] font-semibold">
                  Saved Wishlist
                </span>
                <span className="w-9 h-9 rounded-[8px] bg-[#F5F1E9] flex items-center justify-center text-[#C3A36B]">
                  <Heart className="w-4 h-4" strokeWidth={1.5} />
                </span>
              </div>
              <p className="font-serif text-4xl text-[#44372D]">{wishlistedProducts.length}</p>
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#C3A36B] group-hover:text-[#44372D] font-medium">
                View saved pairs
                <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab('settings')}
              className="text-left group bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-6 transition-all duration-300 hover:border-[#C3A36B] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(68,55,45,0.06)] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] tracking-[0.2em] uppercase text-[#8B8175] font-semibold">
                  Account Status
                </span>
                <span className="w-9 h-9 rounded-[8px] bg-[#F5F1E9] flex items-center justify-center text-[#C3A36B]">
                  <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
                </span>
              </div>
              <p className="font-serif text-3xl text-[#44372D] pt-1">
                {userEmail ? 'Active Member' : 'Guest'}
              </p>
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#C3A36B] group-hover:text-[#44372D] font-medium">
                Manage profile
                <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          </div>
        )}

        {/* ORDERS SECTION (Recent on Overview, Full on Orders tab) */}
        {(tab === 'orders' || tab === 'overview') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl sm:text-3xl text-[#44372D]">
                {tab === 'overview' ? 'Recent Orders' : 'All Orders'}
              </h2>
              <div className="flex items-center gap-4">
                {tab === 'overview' && orders.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-[11px] uppercase tracking-[0.14em] text-[#C3A36B] hover:text-[#44372D] font-semibold"
                  >
                    View All ({orders.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={loadAccount}
                  className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#8B8175] hover:text-[#44372D]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3" aria-busy="true" aria-label="Loading orders">
                {[0, 1].map((i) => (
                  <div
                    key={i}
                    className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="skeleton h-3 w-32 rounded-[4px]" />
                      <div className="skeleton h-4 w-48 rounded-[4px]" />
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="skeleton h-7 w-24 rounded-[6px]" />
                      <div className="skeleton h-5 w-16 rounded-[4px]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : ordersError ? (
              <div className="bg-[#FFFFFF] border border-[#9E3B33]/30 rounded-[var(--radius-product)] p-8 text-center space-y-4">
                <AlertCircle className="w-7 h-7 text-[#9E3B33] mx-auto" />
                <p className="text-sm text-[#9E3B33]">{ordersError}</p>
                <button
                  type="button"
                  onClick={loadAccount}
                  className="px-6 py-2.5 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-xs uppercase tracking-[0.16em]"
                >
                  Retry
                </button>
              </div>
            ) : recentOrders.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-10 text-center space-y-3">
                <Package className="w-8 h-8 text-[#C3A36B] mx-auto" strokeWidth={1.3} />
                <p className="font-serif text-2xl text-[#44372D]">No orders placed yet</p>
                <p className="text-sm text-[#8B8175] max-w-sm mx-auto">
                  Once you confirm an order, your live tracking timeline and receipts will appear here.
                </p>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 mt-2 px-6 py-3 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-[11px] tracking-[0.16em] uppercase hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors"
                >
                  Explore Footwear
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentOrders.map((order) => {
                  const firstItem = order.items?.[0];
                  const eligible = isOrderCancellable(order.orderStatus);
                  const paymentLabel =
                    order.paymentStatus === 'paid'
                      ? 'Paid'
                      : order.paymentMethod === 'cod'
                      ? 'COD · Pending Collection'
                      : order.paymentStatus;
                  return (
                    <div
                      key={order.id}
                      className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:border-[#C3A36B]"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        {firstItem?.imageUrl && (
                          <div className="w-14 h-16 shrink-0 border border-[#E6DED1] bg-[#EAE3D8]/40 rounded-[6px] overflow-hidden">
                            <img
                              src={firstItem.imageUrl}
                              alt={firstItem.productName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-xs tracking-[0.16em] uppercase text-[#C3A36B] font-semibold">
                              {order.orderNumber}
                            </p>
                            <span className="text-[11px] text-[#8B8175]">
                              · {new Date(order.createdAt).toLocaleDateString('en-IN')}
                            </span>
                          </div>
                          <p className="text-sm text-[#44372D] truncate">
                            {order.items?.length > 0
                              ? order.items
                                  .map((i) => `${i.productName} (${i.size} × ${i.quantity})`)
                                  .join(', ')
                              : `${order.paymentMethod?.toUpperCase()} Order`}
                          </p>
                          <p className="text-[11px] text-[#8B8175]">{paymentLabel}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <span
                          className={`px-3 py-1 rounded-[6px] border text-[10px] uppercase tracking-[0.14em] font-semibold ${
                            STATUS_BADGE_STYLES[order.orderStatus] ??
                            'bg-[#F5F1E9] text-[#44372D] border-[#E6DED1]'
                          }`}
                        >
                          {order.orderStatus}
                        </span>
                        <span className="font-semibold text-sm text-[#44372D]">
                          {formatINR(order.totalAmount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrder(order);
                            setShowCancelConfirm(false);
                            setCancelFeedback(null);
                          }}
                          className="px-3.5 py-1.5 rounded-[var(--radius-button)] border border-[#E6DED1] text-[11px] uppercase tracking-[0.12em] text-[#44372D] hover:border-[#44372D] transition-colors"
                        >
                          Details
                        </button>
                        {eligible && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrder(order);
                              setShowCancelConfirm(true);
                              setCancelFeedback(null);
                            }}
                            className="px-3.5 py-1.5 rounded-[var(--radius-button)] border border-[#9E3B33]/40 text-[11px] uppercase tracking-[0.12em] text-[#9E3B33] hover:bg-[#9E3B33]/10 transition-colors"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* WISHLIST TAB */}
        {tab === 'wishlist' && (
          <section id="wishlist" className="space-y-5">
            <h2 className="font-serif text-2xl sm:text-3xl text-[#44372D]">
              Saved Wishlist ({wishlistedProducts.length})
            </h2>

            {wishlistedProducts.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-12 text-center space-y-3">
                <Heart className="w-8 h-8 text-[#C3A36B] mx-auto" strokeWidth={1.3} />
                <p className="font-serif text-2xl text-[#44372D]">Your wishlist is empty</p>
                <p className="text-sm text-[#8B8175]">
                  Tap the heart icon on any silhouette to save it here.
                </p>
                <Link
                  href="/shop"
                  className="inline-block mt-2 px-6 py-3 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-[11px] tracking-[0.16em] uppercase"
                >
                  Browse Collection
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {wishlistedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* ADDRESSES TAB */}
        {tab === 'addresses' && (
          <div className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-8 sm:p-10 space-y-3 max-w-2xl">
            <h2 className="font-serif text-2xl text-[#44372D]">Saved Addresses</h2>
            <p className="text-sm text-[#8B8175] leading-relaxed">
              {userEmail
                ? 'Addresses used during checkout are recorded with each order for quick fulfillment across India.'
                : 'Sign in to view delivery addresses associated with your LUMISOLE orders.'}
            </p>
          </div>
        )}

        {/* SETTINGS TAB */}
        {tab === 'settings' && (
          <div className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-8 sm:p-10 space-y-5 max-w-xl">
            <h2 className="font-serif text-2xl text-[#44372D]">Account Settings</h2>
            <div className="space-y-3 text-sm divide-y divide-[#E6DED1]/70">
              <div className="flex justify-between py-2">
                <span className="text-[#8B8175]">Name</span>
                <span className="font-medium text-[#44372D]">{userName}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#8B8175]">Email</span>
                <span className="font-medium text-[#44372D]">
                  {userEmail ?? 'Not signed in'}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#8B8175]">Mobile</span>
                <span className="font-medium text-[#44372D]">
                  {userMobile || 'Not provided'}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#8B8175]">Password</span>
                <Link
                  href="/forgot-password"
                  className="text-[#44372D] underline hover:text-[#C3A36B]"
                >
                  Reset password
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Order Details & Tracking Modal */}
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
                  Order Tracking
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

            {selectedOrder.orderStatus !== 'Cancelled' ? (
              <div className="space-y-2">
                <p className="text-[10px] tracking-[0.18em] uppercase text-[#8B8175] font-semibold">
                  Fulfillment Progress
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['Confirmed', 'Processing', 'In Transit', 'Delivered'] as const).map(
                    (step, idx) => {
                      const flow = [
                        'Pending',
                        'Confirmed',
                        'Processing',
                        'Processed',
                        'In Transit',
                        'Shipped',
                        'Delivered',
                      ];
                      const reached =
                        flow.indexOf(selectedOrder.orderStatus) >= flow.indexOf(step);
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

            <div className="space-y-1.5 text-xs text-[#8B8175]">
              <p>
                <strong className="text-[#44372D]">Payment:</strong>{' '}
                {selectedOrder.paymentMethod.toUpperCase()} (
                {selectedOrder.paymentStatus === 'paid'
                  ? 'Paid'
                  : selectedOrder.paymentMethod === 'cod'
                  ? 'Pending Collection on Delivery'
                  : selectedOrder.paymentStatus}
                )
              </p>
              {selectedOrder.cancellationReason && (
                <p>
                  <strong className="text-[#9E3B33]">Cancellation Reason:</strong>{' '}
                  {selectedOrder.cancellationReason}
                </p>
              )}
              {selectedOrder.shippingAddress?.city && (
                <p>
                  <strong className="text-[#44372D]">Ship To:</strong>{' '}
                  {selectedOrder.shippingAddress.houseFlat}, {selectedOrder.shippingAddress.street},{' '}
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} –{' '}
                  {selectedOrder.shippingAddress.pinCode}
                </p>
              )}
            </div>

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

            {cancelFeedback && (
              <div
                className={`p-3 rounded-[6px] text-xs border ${
                  cancelFeedback.type === 'success'
                    ? 'bg-[#C3A36B]/15 border-[#C3A36B] text-[#44372D]'
                    : 'bg-[#9E3B33]/10 border-[#9E3B33]/30 text-[#9E3B33]'
                }`}
              >
                {cancelFeedback.text}
              </div>
            )}

            {/* Order Cancellation Section */}
            <div className="border-t border-[#E6DED1] pt-4 space-y-3">
              {isOrderCancellable(selectedOrder.orderStatus) ? (
                !showCancelConfirm ? (
                  <button
                    type="button"
                    onClick={() => setShowCancelConfirm(true)}
                    className="w-full py-2.5 rounded-[var(--radius-button)] border border-[#9E3B33]/50 text-[#9E3B33] text-xs uppercase tracking-[0.15em] font-semibold hover:bg-[#9E3B33]/10 transition-colors"
                  >
                    Cancel Order
                  </button>
                ) : (
                  <div className="bg-[#F5F1E9] border border-[#E6DED1] rounded-[8px] p-4 space-y-3">
                    <p className="text-xs font-semibold text-[#44372D] uppercase tracking-wider">
                      Confirm Order Cancellation
                    </p>
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                        Reason for cancellation
                      </label>
                      <select
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        className="w-full px-3 py-2 border border-[#E6DED1] bg-[#FFFFFF] text-xs rounded-[6px]"
                      >
                        {CANCELLATION_REASONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                    {cancelReason === 'Other' && (
                      <input
                        type="text"
                        value={cancelCustomReason}
                        onChange={(e) => setCancelCustomReason(e.target.value)}
                        placeholder="Please share a brief reason"
                        className="w-full px-3 py-2 border border-[#E6DED1] bg-[#FFFFFF] text-xs rounded-[6px]"
                      />
                    )}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={cancelBusy}
                        onClick={() => setShowCancelConfirm(false)}
                        className="px-4 py-2 border border-[#E6DED1] bg-[#FFFFFF] text-[11px] uppercase tracking-wider text-[#44372D] rounded-[6px]"
                      >
                        Keep Order
                      </button>
                      <button
                        type="button"
                        disabled={cancelBusy}
                        onClick={() => handleCancelOrder(selectedOrder)}
                        className="px-4 py-2 bg-[#9E3B33] text-[#FFFFFF] text-[11px] uppercase tracking-wider font-semibold rounded-[6px] disabled:opacity-60"
                      >
                        {cancelBusy ? 'Cancelling...' : 'Confirm Cancel'}
                      </button>
                    </div>
                  </div>
                )
              ) : (
                selectedOrder.orderStatus !== 'Cancelled' && (
                  <p className="text-[11px] text-[#8B8175] leading-relaxed">
                    {getCancellationBlockMessage(selectedOrder.orderStatus)}{' '}
                    <Link href="/contact" className="underline text-[#44372D]">
                      Contact Support
                    </Link>
                    {selectedOrder.orderStatus === 'Delivered' && (
                      <>
                        {' · '}
                        <Link href="/policies/returns" className="underline text-[#44372D]">
                          Return Policy
                        </Link>
                      </>
                    )}
                  </p>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
