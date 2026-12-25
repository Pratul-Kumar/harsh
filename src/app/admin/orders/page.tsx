import React from 'react';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { mapSupabaseOrder } from '@/lib/utils/orderMapper';
import { OrdersClient } from '@/components/admin/modules/OrdersClient';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const admin = createAdminSupabaseClient();
  const limit = 50;
  const { data } = admin
    ? await admin
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false })
        .limit(limit + 1)
    : { data: [] };

  const rows = data ?? [];
  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor =
    hasMore && sliced.length > 0
      ? String(sliced[sliced.length - 1].created_at ?? '')
      : null;

  return (
    <OrdersClient
      initialOrders={sliced.map(mapSupabaseOrder)}
      initialNextCursor={nextCursor}
    />
  );
}
