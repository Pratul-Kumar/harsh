import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { cancelDemoOrderAtomic } from '@/lib/inventory/storeInventory';
import { mapSupabaseOrder } from '@/lib/utils/orderMapper';
import { invalidateStorefrontCache } from '@/lib/cache/redis';
import { checkRateLimit } from '@/lib/security/rateLimit';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

const cancelBodySchema = z.object({
  reason: z.string().trim().min(3, 'Please select a cancellation reason.').max(300),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const rl = await checkRateLimit({
      request,
      scope: 'orders_cancel',
      maxRequests: 15,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return apiError('Too many cancellation requests. Please try again shortly.', 429);
    }

    const { id: orderId } = await context.params;
    if (!orderId) {
      return apiError('Order ID is required.', 400);
    }

    const body = await request.json().catch(() => null);
    const parsed = cancelBodySchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message || 'Please provide a cancellation reason.',
        400
      );
    }

    const supabase = await createServerSupabaseClient();
    const admin = createAdminSupabaseClient();

    if (supabase && admin) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return apiError('Please sign in to cancel an order.', 401);
      }

      const { data: profile } = await admin
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      const actorRole = profile?.role === 'admin' ? 'admin' : 'customer';

      const { data: rpcRes, error: rpcErr } = await admin.rpc('cancel_order_atomic', {
        p_order_id: orderId,
        p_actor_id: user.id,
        p_actor_email: user.email ?? '',
        p_actor_role: actorRole,
        p_reason: parsed.data.reason,
      });

      if (rpcErr) {
        logServerError('POST /api/orders/[id]/cancel rpc', rpcErr);
        return apiError('Unable to cancel order right now.', 500);
      }

      const result = rpcRes as {
        ok?: boolean;
        status?: number;
        error?: string;
        already_cancelled?: boolean;
      };

      if (!result?.ok) {
        const status =
          result?.status === 403
            ? 403
            : result?.status === 404
            ? 404
            : result?.status === 409
            ? 409
            : 400;
        return apiError(result?.error || 'Order cannot be cancelled.', status);
      }

      const { data: updatedOrder } = await admin
        .from('orders')
        .select('*, order_items(*)')
        .eq('id', orderId)
        .single();

      await invalidateStorefrontCache();

      return apiSuccess({
        cancelled: true,
        alreadyCancelled: Boolean(result.already_cancelled),
        order: updatedOrder ? mapSupabaseOrder(updatedOrder) : undefined,
      });
    }

    // Demo / test store fallback (when Supabase is not configured)
    const result = cancelDemoOrderAtomic({
      orderId,
      actorId: null,
      actorEmail: null,
      actorRole: 'customer',
      reason: parsed.data.reason,
    });

    if (!result.ok) {
      return apiError(result.error, result.status);
    }

    await invalidateStorefrontCache();

    return apiSuccess({
      cancelled: true,
      alreadyCancelled: result.alreadyCancelled,
      order: result.order,
    });
  } catch (err) {
    logServerError('POST /api/orders/[id]/cancel', err);
    return apiError('Unable to process cancellation.', 500);
  }
}
