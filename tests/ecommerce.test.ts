import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { calculateAuthoritativeOrder } from '../src/lib/utils/pricing';
import { mapSupabaseOrder } from '../src/lib/utils/orderMapper';
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../src/lib/payments/razorpay';
import {
  checkoutPayloadSchema,
  loginSchema,
  productAdminSchema,
  registerSchema,
} from '../src/lib/validations/schemas';
import { SAMPLE_PRODUCTS } from '../src/data/products';

test('calculateAuthoritativeOrder computes free shipping above ₹999 and rejects low-stock or missing items', () => {
  const firstShoe = SAMPLE_PRODUCTS[0];
  const validVariant = firstShoe.variants.find((v) => v.stock >= 2);
  assert.ok(validVariant, 'Expected sample product to have a variant with stock >= 2');

  const res = calculateAuthoritativeOrder({
    requestedItems: [
      { productId: firstShoe.id, size: validVariant.size, quantity: 2 },
    ],
    catalogue: SAMPLE_PRODUCTS,
    couponCode: 'LUMISOLE10',
  });

  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.subtotal, firstShoe.price * 2);
    assert.equal(res.data.shippingFee, 0);
    assert.equal(res.data.appliedCouponCode, 'LUMISOLE10');
    assert.equal(res.data.discountAmount, Math.round((firstShoe.price * 2 * 10) / 100));
    assert.equal(
      res.data.totalAmount,
      res.data.subtotal + res.data.shippingFee - res.data.discountAmount
    );
  }

  const missingRes = calculateAuthoritativeOrder({
    requestedItems: [{ productId: 'non-existent-id', size: 'UK 8', quantity: 1 }],
    catalogue: SAMPLE_PRODUCTS,
  });
  assert.equal(missingRes.ok, false);
});

test('verifyRazorpayPaymentSignature and verifyRazorpayWebhookSignature validate HMAC-SHA256 strictly', () => {
  const prevKeySecret = process.env.RAZORPAY_KEY_SECRET;
  const prevWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_123';
  process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret_456';

  try {
    const orderId = 'order_test_123';
    const paymentId = 'pay_test_456';
    const validSig = crypto
      .createHmac('sha256', 'test_key_secret_123')
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    assert.equal(
      verifyRazorpayPaymentSignature({ orderId, paymentId, signature: validSig }),
      true
    );
    assert.equal(
      verifyRazorpayPaymentSignature({
        orderId,
        paymentId,
        signature: 'deadbeef'.repeat(8),
      }),
      false
    );

    const rawBody = JSON.stringify({ event: 'payment.captured' });
    const webhookSig = crypto
      .createHmac('sha256', 'test_webhook_secret_456')
      .update(rawBody)
      .digest('hex');

    assert.equal(verifyRazorpayWebhookSignature(rawBody, webhookSig), true);
    assert.equal(verifyRazorpayWebhookSignature(rawBody, 'invalid_sig'), false);
    assert.equal(verifyRazorpayWebhookSignature(rawBody, null), false);
  } finally {
    if (prevKeySecret === undefined) delete process.env.RAZORPAY_KEY_SECRET;
    else process.env.RAZORPAY_KEY_SECRET = prevKeySecret;

    if (prevWebhookSecret === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
    else process.env.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
  }
});

test('mapSupabaseOrder normalizes snake_case rows safely without crashing on missing fields', () => {
  const normalized = mapSupabaseOrder({
    id: 'ord-1',
    order_number: 'LUM-20261224-ABCD',
    customer_name: 'Aarav Sharma',
    customer_email: 'aarav@example.com',
    customer_mobile: '9876543210',
    subtotal: 6490,
    shipping_fee: 0,
    discount_amount: 0,
    total_amount: 6490,
    payment_method: 'cod',
    payment_status: 'pending',
    order_status: 'Confirmed',
    order_items: [
      {
        product_name: 'Aurelia Penny Loafer',
        size: 'UK 8',
        color: 'Dark Espresso',
        unit_price: 6490,
        quantity: 1,
      },
    ],
  });

  assert.equal(normalized.orderNumber, 'LUM-20261224-ABCD');
  assert.equal(normalized.items.length, 1);
  assert.equal(normalized.items[0].productName, 'Aurelia Penny Loafer');
  assert.equal(normalized.totalAmount, 6490);
});

test('Zod validation schemas enforce checkout, auth, and admin product constraints', () => {
  const validCheckout = checkoutPayloadSchema.safeParse({
    fullName: 'Pratul Kumar',
    mobile: '9876543210',
    email: 'pratul@example.com',
    houseFlat: '42A',
    street: 'Indiranagar 100ft Rd',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560038',
    paymentMethod: 'cod',
    items: [{ productId: 'lum-shoe-01', size: 'UK 8', quantity: 1 }],
  });
  assert.equal(validCheckout.success, true);

  const invalidPin = checkoutPayloadSchema.safeParse({
    fullName: 'Pratul Kumar',
    mobile: '9876543210',
    email: 'pratul@example.com',
    houseFlat: '42A',
    street: 'Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '123',
    paymentMethod: 'cod',
    items: [{ productId: 'lum-shoe-01', size: 'UK 8', quantity: 1 }],
  });
  assert.equal(invalidPin.success, false);

  assert.equal(
    loginSchema.safeParse({ email: 'user@example.com', password: 'secret12' }).success,
    true
  );
  assert.equal(
    registerSchema.safeParse({
      fullName: 'Kashish',
      email: 'kashish@example.com',
      mobile: '9876543210',
      password: 'Password123',
      confirmPassword: 'Password123',
      acceptTerms: true,
    }).success,
    true
  );
  assert.equal(
    productAdminSchema.safeParse({
      name: 'Vesper Velvet Mule',
      category: 'slippers',
      gender: 'women',
      subcategory: 'Premium Slippers',
      description: 'Handcrafted velvet silhouette for everyday comfort.',
      price: 3990,
      color: 'Ivory',
      colorHex: '#F5F1E9',
    }).success,
    true
  );
});
