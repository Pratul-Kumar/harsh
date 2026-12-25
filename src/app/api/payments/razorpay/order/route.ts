import { getRazorpayClient, isRazorpayConfigured } from '@/lib/payments/razorpay';
import { isOnlinePaymentEnabled } from '@/lib/payments/provider';
import { checkoutPayloadSchema } from '@/lib/validations/schemas';
import { getDemoProducts } from '@/data/store';
import { calculateAuthoritativeOrder } from '@/lib/utils/pricing';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

export async function POST(request: Request) {
  if (!isOnlinePaymentEnabled()) {
    return apiError(
      'Online payment methods are currently disabled. Only Cash on Delivery (COD) is accepted.',
      403,
      { onlinePaymentsEnabled: false }
    );
  }

  if (!isRazorpayConfigured()) {
    return apiError(
      'Razorpay is not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
      503,
      { configured: false }
    );
  }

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

    if (parsed.data.paymentMethod === 'cod') {
      return apiError('Use /api/orders for Cash on Delivery orders.', 400);
    }

    const pricing = calculateAuthoritativeOrder({
      requestedItems: parsed.data.items,
      catalogue: getDemoProducts(),
      couponCode: parsed.data.couponCode,
    });

    if (!pricing.ok) {
      return apiError(pricing.error, 400);
    }

    const { totalAmount } = pricing.data;
    if (totalAmount <= 0) {
      return apiError('Order total must be greater than zero for online payment.', 400);
    }

    const client = getRazorpayClient();
    if (!client) {
      return apiError('Razorpay client unavailable.', 503, { configured: false });
    }

    const receipt = `lumisole_${Date.now()}`;
    const order = await client.orders.create({
      amount: Math.round(totalAmount * 100),
      currency: 'INR',
      receipt,
      notes: {
        customerEmail: parsed.data.email,
        paymentMethod: parsed.data.paymentMethod,
      },
    });

    return apiSuccess({
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
      keyId: process.env.RAZORPAY_KEY_ID,
      totalAmount,
    });
  } catch (err) {
    logServerError('POST /api/payments/razorpay/order', err);
    return apiError('Failed to create Razorpay order.', 500);
  }
}
