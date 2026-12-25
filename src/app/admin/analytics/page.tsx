import React from 'react';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getLiveProducts } from '@/lib/products/catalogue';
import { mapSupabaseOrder } from '@/lib/utils/orderMapper';
import { AnalyticsClient } from '@/components/admin/modules/AnalyticsClient';

export const dynamic = 'force-dynamic';

export default async function AdminAnalyticsPage() {
  const admin = createAdminSupabaseClient();
  const [products, ordersRes] = await Promise.all([
    getLiveProducts(),
    admin
      ? admin
          .from('orders')
          .select('*, order_items(*)')
          .order('created_at', { ascending: false })
          .limit(300)
      : Promise.resolve({ data: [] }),
  ]);

  return (
    <AnalyticsClient
      products={products}
      orders={(ordersRes.data ?? []).map(mapSupabaseOrder)}
    />
  );
}
