import { requireAdmin, recordAuditLog } from '@/lib/auth/adminGuard';
import { mapSupabaseOrder } from '@/lib/utils/orderMapper';
import { isValidStatusTransition } from '@/lib/orders/lifecycle';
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

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return apiError(auth.error, auth.status);
  }

  const url = new URL(request.url);
  const cursor = url?.searchParams.get('cursor');
  const statusFilter = url?.searchParams.get('status');
  const rawLimit = Number(url?.searchParams.get('limit') ?? 50);
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(Math.floor(rawLimit), 100))
    : 50;

  let query = auth.admin
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false })
    .limit(limit + 1);

  if (cursor) {
    query = query.lt('created_at', cursor);
  }
  if (statusFilter && statusFilter !== 'all') {
    query = query.eq('order_status', statusFilter);
  }

  const { data, error } = await query;

  if (error) {
    logServerError('GET /api/admin/orders', error);
    return apiError('Unable to fetch orders.', 500);
  }

  const rows = data ?? [];
  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor =
    hasMore && sliced.length > 0
      ? String(sliced[sliced.length - 1].created_at ?? '')
      : null;

  return apiSuccess({
    orders: sliced.map(mapSupabaseOrder),
    pagination: { limit, hasMore, nextCursor },
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return apiError(auth.error, auth.status);
  }

  const body = await request.json().catch(() => null);
  const { orderId, orderStatus, paymentStatus, markCodCollected, cancellationReason } =
    body ?? {};

  if (!orderId) {
    return apiError('Order ID is required.', 400);
  }

  const { data: currentOrder, error: fetchErr } = await auth.admin
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', orderId)
    .maybeSingle();

  if (fetchErr || !currentOrder) {
    return apiError('Order not found.', 404);
  }

  const currentStatus = currentOrder.order_status as OrderStatus;

  if (orderStatus !== undefined) {
    if (!ALLOWED_STATUSES.includes(orderStatus)) {
      return apiError('Invalid order status.', 400);
    }

    if (!isValidStatusTransition(currentStatus, orderStatus)) {
      return apiError(
        `Invalid status transition: cannot move from ${currentStatus} to ${orderStatus}.`,
        400
      );
    }

    // If cancelling, use atomic cancellation RPC so inventory is restored safely
    if (orderStatus === 'Cancelled') {
      const reason =
        typeof cancellationReason === 'string' && cancellationReason.trim()
          ? cancellationReason.trim()
          : 'Cancelled by administrator';

      const { data: rpcRes, error: rpcErr } = await auth.admin.rpc('cancel_order_atomic', {
        p_order_id: orderId,
        p_actor_id: auth.user.id,
        p_actor_email: auth.user.email ?? '',
        p_actor_role: 'admin',
        p_reason: reason,
      });

      if (rpcErr && rpcErr.code !== '42883' && rpcErr.code !== 'PGRST202') {
        logServerError('PATCH /api/admin/orders cancel rpc', rpcErr);
        return apiError('Unable to cancel order.', 500);
      }

      if (!rpcErr && rpcRes) {
        const resObj = rpcRes as { ok?: boolean; status?: number; error?: string };
        if (!resObj.ok) {
          return apiError(
            resObj.error || 'Order cannot be cancelled.',
            resObj.status === 409 ? 409 : 400
          );
        }
        const { data: updated } = await auth.admin
          .from('orders')
          .select('*, order_items(*)')
          .eq('id', orderId)
          .single();

        await recordAuditLog({
          admin: auth.admin,
          actorId: auth.user.id,
          actorEmail: auth.user.email,
          action: 'order.cancel',
          entityType: 'order',
          entityId: orderId,
          details: { previousStatus: currentStatus, reason },
        });

        return apiSuccess({ order: mapSupabaseOrder(updated) });
      }
    }
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (orderStatus) {
    updates.order_status = orderStatus;
  }

  if (markCodCollected === true) {
    updates.payment_status = 'paid';
    updates.cod_collected_at = new Date().toISOString();
    updates.cod_collected_by = auth.user.id;
  } else if (
    paymentStatus &&
    ['pending', 'pending_collection', 'paid', 'failed', 'refunded'].includes(paymentStatus)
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
    return apiError('Unable to update order.', 500);
  }

  if (orderStatus && orderStatus !== currentStatus) {
    await auth.admin.from('order_status_history').insert({
      order_id: orderId,
      previous_status: currentStatus,
      new_status: orderStatus,
      changed_by: auth.user.id,
      changed_by_email: auth.user.email ?? null,
    });
  }

  await recordAuditLog({
    admin: auth.admin,
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: markCodCollected ? 'order.cod_collected' : 'order.status_update',
    entityType: 'order',
    entityId: orderId,
    details: {
      previousStatus: currentStatus,
      orderStatus: orderStatus ?? currentStatus,
      markCodCollected: Boolean(markCodCollected),
    },
  });

  return apiSuccess({ order: mapSupabaseOrder(data) });
}
