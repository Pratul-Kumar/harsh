import { z } from 'zod';
import {
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
} from '@/lib/payments/razorpay';
import { isOnlinePaymentEnabled } from '@/lib/payments/provider';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { generateOrderNumber } from '@/lib/utils/format';
import { checkoutPayloadSchema } from '@/lib/validations/schemas';
import { addDemoOrder, getDemoProducts } from '@/data/store';
import { calculateAuthoritativeOrder } from '@/lib/utils/pricing';
import { sendOrderNotificationEmails } from '@/lib/email/orderEmails';
import { mapSupabaseOrder } from '@/lib/utils/orderMapper';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';
import type { Order } from '@/types/ecommerce';

const verifyRequestSchema = z.object({
  razorpay_order_id: z.string().trim().min(1).max(120),
  razorpay_payment_id: z.string().trim().min(1).max(120),
  razorpay_signature: z.string().trim().min(1).max(256),
  checkout: checkoutPayloadSchema,
});

export async function POST(request: Request) {
  if (!isOnlinePaymentEnabled()) {
    return apiError(
      'Online payment methods are currently disabled. Only Cash on Delivery (COD) is accepted.',
      403,
      { onlinePaymentsEnabled: false }
    );
  }

  if (!isRazorpayConfigured()) {
    return apiError('Razorpay is not configured on the server.', 503, {
      configured: false,
    });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = verifyRequestSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message || 'Missing or invalid payment verification parameters.',
        400
      );
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, checkout } =
      parsed.data;

    const valid = verifyRazorpayPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!valid) {
      return apiError('Payment signature verification failed.', 400);
    }

    const pricing = calculateAuthoritativeOrder({
      requestedItems: checkout.items,
      catalogue: getDemoProducts(),
      couponCode: checkout.couponCode,
    });

    if (!pricing.ok) {
      return apiError(pricing.error, 400);
    }

    const { orderItems, subtotal, shippingFee, discountAmount, appliedCouponCode, totalAmount } =
      pricing.data;

    const supabase = await createServerSupabaseClient();
    const admin = createAdminSupabaseClient();

    if (supabase && admin) {
      // Duplicate payment protection
      const { data: existingPayment } = await admin
        .from('payments')
        .select('id, order_id')
        .eq('provider_payment_id', razorpay_payment_id)
        .maybeSingle();

      if (existingPayment) {
        const { data: existingOrder } = await admin
          .from('orders')
          .select('*, order_items(*)')
          .eq('id', existingPayment.order_id)
          .maybeSingle();

        return apiSuccess({
          verified: true,
          duplicate: true,
          order: existingOrder ? mapSupabaseOrder(existingOrder) : undefined,
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
        });
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      const orderNumber = generateOrderNumber();
      const shippingAddress = {
        fullName: checkout.fullName,
        mobile: checkout.mobile,
        email: checkout.email,
        houseFlat: checkout.houseFlat,
        street: checkout.street,
        city: checkout.city,
        state: checkout.state,
        pinCode: checkout.pinCode,
      };

      const baseOrderRow = {
        order_number: orderNumber,
        user_id: user?.id ?? null,
        customer_name: checkout.fullName,
        customer_email: checkout.email,
        customer_mobile: checkout.mobile,
        shipping_address: shippingAddress,
        subtotal,
        shipping_fee: shippingFee,
        discount_amount: discountAmount,
        coupon_code: appliedCouponCode ?? null,
        total_amount: totalAmount,
        payment_method: checkout.paymentMethod,
        payment_status: 'paid',
        order_status: 'Confirmed',
      };

      let insertedOrder: { id: string } | null = null;
      let orderErr: { message: string; code?: string } | null = null;

      const withKeyRes = await admin
        .from('orders')
        .insert({ ...baseOrderRow, idempotency_key: razorpay_order_id })
        .select('id')
        .single();
      insertedOrder = withKeyRes.data;
      orderErr = withKeyRes.error;

      if (orderErr?.code === '23505') {
        // Atomic duplicate protection: concurrent verification already created this order
        const { data: concurrentOrder } = await admin
          .from('orders')
          .select('*, order_items(*)')
          .eq('idempotency_key', razorpay_order_id)
          .maybeSingle();

        return apiSuccess({
          verified: true,
          duplicate: true,
          order: concurrentOrder ? mapSupabaseOrder(concurrentOrder) : undefined,
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
        });
      }

      if (orderErr && (orderErr.code === '42703' || orderErr.code === 'PGRST204')) {
        const fallbackRes = await admin
          .from('orders')
          .insert(baseOrderRow)
          .select('id')
          .single();
        insertedOrder = fallbackRes.data;
        orderErr = fallbackRes.error;
      }

      if (orderErr || !insertedOrder) {
        logServerError('POST /api/payments/razorpay/verify insert order', orderErr);
        return apiError('Payment verified, but order creation failed.', 500);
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
        logServerError('POST /api/payments/razorpay/verify insert items', itemsErr);
        return apiError('Failed to persist order items.', 500);
      }

      const { error: payErr } = await admin.from('payments').insert({
        order_id: insertedOrder.id,
        provider: 'razorpay',
        provider_order_id: razorpay_order_id,
        provider_payment_id: razorpay_payment_id,
        provider_signature: razorpay_signature,
        amount: totalAmount,
        currency: 'INR',
        status: 'verified',
      });

      if (payErr) {
        logServerError('POST /api/payments/razorpay/verify insert payment', payErr);
      }

      const order: Order = {
        id: insertedOrder.id,
        userId: user?.id ?? null,
        orderNumber,
        customerName: checkout.fullName,
        customerEmail: checkout.email,
        customerMobile: checkout.mobile,
        shippingAddress,
        items: orderItems,
        subtotal,
        shippingFee,
        discountAmount,
        couponCode: appliedCouponCode,
        totalAmount,
        paymentMethod: checkout.paymentMethod,
        paymentStatus: 'paid',
        orderStatus: 'Confirmed',
        createdAt: new Date().toISOString(),
      };

      const emailStatus = await sendOrderNotificationEmails(order);

      return apiSuccess(
        {
          verified: true,
          order,
          emailStatus,
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
        },
        201
      );
    }

    // Fallback when Supabase is not configured in local dev
    const orderNumber = generateOrderNumber();
    const fallbackOrder: Order = {
      id: crypto.randomUUID(),
      orderNumber,
      customerName: checkout.fullName,
      customerEmail: checkout.email,
      customerMobile: checkout.mobile,
      shippingAddress: {
        fullName: checkout.fullName,
        mobile: checkout.mobile,
        email: checkout.email,
        houseFlat: checkout.houseFlat,
        street: checkout.street,
        city: checkout.city,
        state: checkout.state,
        pinCode: checkout.pinCode,
      },
      items: orderItems,
      subtotal,
      shippingFee,
      discountAmount,
      couponCode: appliedCouponCode,
      totalAmount,
      paymentMethod: checkout.paymentMethod,
      paymentStatus: 'paid',
      orderStatus: 'Confirmed',
      createdAt: new Date().toISOString(),
    };
    addDemoOrder(fallbackOrder);
    const emailStatus = await sendOrderNotificationEmails(fallbackOrder);

    return apiSuccess(
      {
        verified: true,
        order: fallbackOrder,
        emailStatus,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
      },
      201
    );
  } catch (err) {
    logServerError('POST /api/payments/razorpay/verify', err);
    return apiError('Payment verification error.', 400);
  }
}
