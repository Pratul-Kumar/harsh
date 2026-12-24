import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { mapSupabaseOrder } from '@/lib/utils/orderMapper';
import type { OrderStatus } from '@/types/ecommerce';

const ALLOWED_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Processed',
  'In Transit',
  'Shipped',
  'Delivered',
  'Cancelled',
];

async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  const admin = createAdminSupabaseClient();

  if (!supabase || !admin) {
    return {
      ok: false as const,
      status: 503,
      error: 'Supabase authentication is not configured on this server.',
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false as const, status: 401, error: 'Authentication required.' };
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return { ok: false as const, status: 403, error: 'Administrator privileges required.' };
  }

  return { ok: true as const, admin };
}

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { data, error } = await auth.admin
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ orders: (data ?? []).map(mapSupabaseOrder) });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const { orderId, orderStatus, paymentStatus } = body;
  if (!orderId || !ALLOWED_STATUSES.includes(orderStatus)) {
    return NextResponse.json({ error: 'Invalid orderId or status' }, { status: 400 });
  }

  const updates: Record<string, unknown> = {
    order_status: orderStatus,
    updated_at: new Date().toISOString(),
  };

  if (
    paymentStatus &&
    ['pending', 'paid', 'failed', 'refunded'].includes(paymentStatus)
  ) {
    updates.payment_status = paymentStatus;
  }

  const { data, error } = await auth.admin
    .from('orders')
    .update(updates)
    .eq('id', orderId)
    .select('*, order_items(*)')
    .single();

  if (error) {
    return NextResponse.json(
      {
        error:
          error.message.includes('orders_order_status_check')
            ? 'Please run supabase/migrations/003_order_statuses_and_tracking.sql in Supabase SQL Editor to enable "Processed" and "In Transit" statuses.'
            : error.message,
      },
      { status: 500 }
    );
  }
  return NextResponse.json({ order: mapSupabaseOrder(data) });
}
