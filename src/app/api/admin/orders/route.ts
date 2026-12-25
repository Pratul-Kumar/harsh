import { requireAdmin, recordAuditLog } from '@/lib/auth/adminGuard';
import { mapSupabaseOrder } from '@/lib/utils/orderMapper';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';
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

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return apiError(auth.error, auth.status);
  }

  const { data, error } = await auth.admin
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false });

  if (error) {
    logServerError('GET /api/admin/orders', error);
    return apiError('Unable to fetch orders.', 500);
  }
  return apiSuccess({ orders: (data ?? []).map(mapSupabaseOrder) });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return apiError(auth.error, auth.status);
  }

  const body = await request.json().catch(() => null);
  const { orderId, orderStatus, paymentStatus } = body ?? {};
  if (!orderId || !ALLOWED_STATUSES.includes(orderStatus)) {
    return apiError('Invalid orderId or status.', 400);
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
    logServerError('PATCH /api/admin/orders', error);
    return apiError(
      error.code === '23514'
        ? 'Please run supabase/migrations/003_order_statuses_and_tracking.sql in Supabase SQL Editor to enable "Processed" and "In Transit" statuses.'
        : 'Unable to update order status.',
      500
    );
  }

  await recordAuditLog({
    admin: auth.admin,
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: 'order.status_update',
    entityType: 'order',
    entityId: orderId,
    details: { orderStatus, paymentStatus: paymentStatus ?? null },
  });

  return apiSuccess({ order: mapSupabaseOrder(data) });
}
