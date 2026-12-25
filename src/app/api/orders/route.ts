import { checkoutPayloadSchema } from '@/lib/validations/schemas';
import { generateOrderNumber } from '@/lib/utils/format';
import { addDemoOrder, getDemoOrders } from '@/data/store';
import { getLiveProducts } from '@/lib/products/catalogue';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { sendOrderNotificationEmails } from '@/lib/email/orderEmails';
import { mapSupabaseOrder } from '@/lib/utils/orderMapper';
import { calculateAuthoritativeOrder } from '@/lib/utils/pricing';
import { isPaymentMethodAllowed } from '@/lib/payments/provider';
import {
  deductDemoOrderStock,
  recordDemoStatusHistory,
} from '@/lib/inventory/storeInventory';
import { invalidateStorefrontCache } from '@/lib/cache/redis';
import { checkRateLimit } from '@/lib/security/rateLimit';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';
import type { Order } from '@/types/ecommerce';

const recentCodKeys = new Map<string, { order: Order; expiresAt: number }>();

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return apiError('Unauthorized', 401);
      }
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        logServerError('GET /api/orders', error);
        return apiError('Unable to load orders at this time.', 500);
      }
      return apiSuccess({ orders: (data ?? []).map(mapSupabaseOrder) });
    }

    return apiSuccess({ orders: getDemoOrders(), configured: false });
  } catch (err) {
    logServerError('GET /api/orders', err);
    return apiError('Unable to load orders at this time.', 500);
  }
}

export async function POST(request: Request) {
  try {
    const rl = await checkRateLimit({
      request,
      scope: 'orders_create',
      maxRequests: 15,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return apiError('Too many order requests. Please wait a moment and try again.', 429);
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return apiError('Invalid request payload.', 400);
    }

    const parsed = checkoutPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message || 'Invalid checkout details.',
        400
      );
    }

    if (!isPaymentMethodAllowed(parsed.data.paymentMethod)) {
      return apiError(
        'Online payment methods are currently disabled. Only Cash on Delivery (COD) is available.',
        403
      );
    }

    if (parsed.data.paymentMethod !== 'cod') {
      return apiError(
        'Online / UPI payments must be created via /api/payments/razorpay/order and verified cryptographically.',
        400
      );
    }

    const idempotencyKey = parsed.data.idempotencyKey?.trim();
    if (idempotencyKey) {
      const cached = recentCodKeys.get(idempotencyKey);
      if (cached && cached.expiresAt > Date.now()) {
        return apiSuccess({ order: cached.order, duplicate: true }, 200);
      }
    }

    const catalogue = await getLiveProducts();
    const pricing = calculateAuthoritativeOrder({
      requestedItems: parsed.data.items,
      catalogue,
      couponCode: parsed.data.couponCode,
    });

    if (!pricing.ok) {
      return apiError(pricing.error, 400);
    }

    const { orderItems, subtotal, shippingFee, discountAmount, appliedCouponCode, totalAmount } =
      pricing.data;

    const orderNumber = generateOrderNumber();
    const order: Order = {
      id: crypto.randomUUID(),
      orderNumber,
      customerName: parsed.data.fullName,
      customerEmail: parsed.data.email,
      customerMobile: parsed.data.mobile,
      shippingAddress: {
        fullName: parsed.data.fullName,
        mobile: parsed.data.mobile,
        email: parsed.data.email,
        houseFlat: parsed.data.houseFlat,
        street: parsed.data.street,
        city: parsed.data.city,
        state: parsed.data.state,
        pinCode: parsed.data.pinCode,
      },
      items: orderItems,
      subtotal,
      shippingFee,
      discountAmount,
      couponCode: appliedCouponCode,
      totalAmount,
      paymentMethod: 'cod',
      paymentStatus: 'pending_collection',
      orderStatus: 'Pending',
      createdAt: new Date().toISOString(),
    };

    const supabase = await createServerSupabaseClient();
    const admin = createAdminSupabaseClient();

    if (supabase && admin) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      // Try atomic PostgreSQL RPC (Migration 005) first
      const { data: rpcData, error: rpcError } = await admin.rpc(
        'place_cod_order_atomic',
        {
          p_order_number: order.orderNumber,
          p_user_id: user?.id ?? null,
          p_customer_name: order.customerName,
          p_customer_email: order.customerEmail,
          p_customer_mobile: order.customerMobile,
          p_shipping_address: order.shippingAddress,
          p_subtotal: order.subtotal,
          p_shipping_fee: order.shippingFee,
          p_discount_amount: order.discountAmount,
          p_coupon_code: order.couponCode ?? null,
          p_total_amount: order.totalAmount,
          p_idempotency_key: idempotencyKey ?? null,
          p_items: orderItems.map((it) => ({
            product_id: it.productId,
            product_name: it.productName,
            size: it.size,
            color: it.color,
            unit_price: it.unitPrice,
            quantity: it.quantity,
            image_url: it.imageUrl,
          })),
        }
      );

      if (!rpcError && rpcData) {
        const result = rpcData as {
          ok?: boolean;
          duplicate?: boolean;
          order_id?: string;
        };
        if (result.duplicate && result.order_id) {
          const { data: existing } = await admin
            .from('orders')
            .select('*, order_items(*)')
            .eq('id', result.order_id)
            .single();
          if (existing) {
            return apiSuccess(
              { order: mapSupabaseOrder(existing), duplicate: true },
              200
            );
          }
        }
        if (result.order_id) {
          order.id = result.order_id;
          order.userId = user?.id ?? null;
        }
      } else if (rpcError && rpcError.code !== '42883' && rpcError.code !== 'PGRST202') {
        // Real domain error from RPC (e.g. Insufficient stock)
        logServerError('POST /api/orders rpc', rpcError);
        const msg = rpcError.message?.includes('Insufficient stock')
          ? rpcError.message
          : 'Unable to place order. Please check stock and try again.';
        return apiError(msg, 400);
      } else {
        // Graceful fallback if Migration 005 RPC has not been applied yet
        if (idempotencyKey) {
          const { data: existingOrder, error: existingErr } = await admin
            .from('orders')
            .select('*, order_items(*)')
            .eq('idempotency_key', idempotencyKey)
            .maybeSingle();

          if (!existingErr && existingOrder) {
            return apiSuccess(
              { order: mapSupabaseOrder(existingOrder), duplicate: true },
              200
            );
          }
        }

        const baseInsert = {
          order_number: order.orderNumber,
          user_id: user?.id ?? null,
          customer_name: order.customerName,
          customer_email: order.customerEmail,
          customer_mobile: order.customerMobile,
          shipping_address: order.shippingAddress,
          subtotal: order.subtotal,
          shipping_fee: order.shippingFee,
          discount_amount: order.discountAmount,
          coupon_code: order.couponCode ?? null,
          total_amount: order.totalAmount,
          payment_method: 'cod',
          payment_status: 'pending',
          order_status: 'Pending',
        };

        const { data: insertedOrder, error: orderErr } = await admin
          .from('orders')
          .insert(baseInsert)
          .select('id')
          .single();

        if (orderErr || !insertedOrder) {
          logServerError('POST /api/orders fallback insert', orderErr);
          return apiError('Unable to persist order. Please try again.', 500);
        }

        await admin.from('order_items').insert(
          orderItems.map((it) => ({
            order_id: insertedOrder.id,
            product_name: it.productName,
            size: it.size,
            color: it.color,
            unit_price: it.unitPrice,
            quantity: it.quantity,
            image_url: it.imageUrl,
          }))
        );

        order.id = insertedOrder.id;
        order.userId = user?.id ?? null;
      }
    } else {
      // Demo / test store: atomic stock deduction before persisting order
      const stockRes = deductDemoOrderStock(orderItems, order.id);
      if (!stockRes.ok) {
        return apiError(stockRes.error, 400);
      }
      addDemoOrder(order);
      recordDemoStatusHistory({
        orderId: order.id,
        previousStatus: null,
        newStatus: 'Pending',
        changedByEmail: order.customerEmail,
        note: 'COD order placed',
      });
    }

    if (idempotencyKey) {
      recentCodKeys.set(idempotencyKey, {
        order,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });
    }

    await invalidateStorefrontCache();
    const emailStatus = await sendOrderNotificationEmails(order);

    return apiSuccess({ order, emailStatus }, 201);
  } catch (err) {
    logServerError('POST /api/orders', err);
    return apiError('Unable to create order.', 400);
  }
}
