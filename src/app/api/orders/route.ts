import { checkoutPayloadSchema } from '@/lib/validations/schemas';
import { generateOrderNumber } from '@/lib/utils/format';
import { addDemoOrder, getDemoOrders, getDemoProducts } from '@/data/store';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { sendOrderNotificationEmails } from '@/lib/email/orderEmails';
import { mapSupabaseOrder } from '@/lib/utils/orderMapper';
import { calculateAuthoritativeOrder } from '@/lib/utils/pricing';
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

    const pricing = calculateAuthoritativeOrder({
      requestedItems: parsed.data.items,
      catalogue: getDemoProducts(),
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
      paymentStatus: 'pending',
      orderStatus: 'Confirmed',
      createdAt: new Date().toISOString(),
    };

    const supabase = await createServerSupabaseClient();
    const admin = createAdminSupabaseClient();
    if (supabase && admin) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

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
        order_status: 'Confirmed',
      };

      let insertedOrder: { id: string } | null = null;
      let orderErr: { message: string; code?: string } | null = null;

      if (idempotencyKey) {
        const res = await admin
          .from('orders')
          .insert({ ...baseInsert, idempotency_key: idempotencyKey })
          .select('id')
          .single();
        insertedOrder = res.data;
        orderErr = res.error;

        if (orderErr && (orderErr.code === '42703' || orderErr.code === 'PGRST204')) {
          const fallbackRes = await admin
            .from('orders')
            .insert(baseInsert)
            .select('id')
            .single();
          insertedOrder = fallbackRes.data;
          orderErr = fallbackRes.error;
        }
      } else {
        const res = await admin
          .from('orders')
          .insert(baseInsert)
          .select('id')
          .single();
        insertedOrder = res.data;
        orderErr = res.error;
      }

      if (orderErr || !insertedOrder) {
        logServerError('POST /api/orders insert order', orderErr);
        return apiError('Unable to persist order. Please try again.', 500);
      }

      const { error: itemsErr } = await admin.from('order_items').insert(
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

      if (itemsErr) {
        logServerError('POST /api/orders insert items', itemsErr);
        return apiError('Unable to save order items. Please try again.', 500);
      }

      order.id = insertedOrder.id;
      order.userId = user?.id ?? null;
    } else {
      addDemoOrder(order);
    }

    if (idempotencyKey) {
      recentCodKeys.set(idempotencyKey, {
        order,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });
    }

    const emailStatus = await sendOrderNotificationEmails(order);

    return apiSuccess({ order, emailStatus }, 201);
  } catch (err) {
    logServerError('POST /api/orders', err);
    return apiError('Unable to create order.', 400);
  }
}
