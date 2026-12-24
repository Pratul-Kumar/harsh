'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, Package, Heart, User } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useStore } from '@/context/StoreContext';
import { SAMPLE_PRODUCTS } from '@/data/products';
import { ProductCard } from '@/components/products/ProductCard';
import { formatINR } from '@/lib/utils/format';
import type { Order } from '@/types/ecommerce';

export default function AccountPage() {
  const router = useRouter();
  const { wishlist } = useStore();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('LUMISOLE Member');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const supabase = createClient();
      if (supabase) {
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
        }
      }

      try {
        const res = await fetch('/api/orders');
        if (res.ok) {
          const data = await res.json();
          setOrders(data.orders ?? []);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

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
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
        {/* Header */}
        <div className="bg-[#FFFFFF] border border-[#E6DED1] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-[#44372D] text-[#C3A36B] flex items-center justify-center">
              <User className="w-6 h-6" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-[11px] tracking-[0.22em] uppercase text-[#C3A36B] font-semibold">
                Customer Account
              </p>
              <h1 className="font-serif text-3xl text-[#44372D]">
                {userEmail ? userName : 'Guest Overview'}
              </h1>
              <p className="text-xs text-[#8B8175] mt-0.5">
                {userEmail ?? 'Sign in to sync orders and saved addresses with Supabase Auth.'}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            {userEmail ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-5 py-3 border border-[#44372D] text-xs tracking-[0.16em] uppercase text-[#44372D] hover:bg-[#44372D] hover:text-[#F5F1E9] transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            ) : (
              <Link
                href="/login"
                className="px-6 py-3 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.16em] uppercase"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>

        {/* Orders */}
        <section className="space-y-5">
          <div className="flex items-center gap-2.5 border-b border-[#E6DED1] pb-3">
            <Package className="w-5 h-5 text-[#C3A36B]" strokeWidth={1.5} />
            <h2 className="font-serif text-3xl text-[#44372D]">My Orders</h2>
          </div>

          {loading ? (
            <p className="text-sm text-[#8B8175]">Loading orders...</p>
          ) : orders.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#E6DED1] p-10 text-center space-y-3">
              <p className="font-serif text-2xl text-[#44372D]">No orders placed yet</p>
              <p className="text-sm text-[#8B8175]">
                Once you place an order, you can track its status and details here.
              </p>
              <Link
                href="/shop"
                className="inline-block mt-2 px-6 py-3 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.16em] uppercase"
              >
                Explore Footwear
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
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
                      {order.items?.length ?? 0} item(s) · {order.paymentMethod.toUpperCase()}
                    </p>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="px-3 py-1 bg-[#F5F1E9] border border-[#E6DED1] text-xs uppercase tracking-wider text-[#44372D]">
                      {order.orderStatus}
                    </span>
                    <span className="font-medium text-[#44372D]">
                      {formatINR(order.totalAmount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Wishlist */}
        <section id="wishlist" className="space-y-5">
          <div className="flex items-center gap-2.5 border-b border-[#E6DED1] pb-3">
            <Heart className="w-5 h-5 text-[#C3A36B]" strokeWidth={1.5} />
            <h2 className="font-serif text-3xl text-[#44372D]">
              Wishlist ({wishlistedProducts.length})
            </h2>
          </div>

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
      </div>
    </div>
  );
}
