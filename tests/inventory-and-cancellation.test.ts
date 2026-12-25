import test from 'node:test';
import assert from 'node:assert/strict';
import { addDemoOrder, getDemoProducts } from '../src/data/store';
import {
  adjustDemoVariantStock,
  cancelDemoOrderAtomic,
  deductDemoOrderStock,
  getDemoOrderStatusHistory,
  updateDemoOrderLifecycle,
} from '../src/lib/inventory/storeInventory';
import {
  getEnabledPaymentMethods,
  isOnlinePaymentEnabled,
} from '../src/lib/payments/provider';
import { isValidStatusTransition } from '../src/lib/orders/lifecycle';
import { POST as createCodOrder } from '../src/app/api/orders/route';
import { POST as createRazorpayOrder } from '../src/app/api/payments/razorpay/order/route';
import { POST as verifyRazorpayPayment } from '../src/app/api/payments/razorpay/verify/route';
import type { Order } from '../src/types/ecommerce';

test('Full inventory & cancellation journey: 20 -> order 2 -> 18 -> cancel -> 20 -> repeat cancel stays 20', () => {
  const products = getDemoProducts();
  const product = products[0];
  const uk7Before = product.variants.find((v) => v.size === 'UK 7')?.stock;

  // 1. Admin sets UK 8 stock to 20
  const setRes = adjustDemoVariantStock({
    productId: product.id,
    size: 'UK 8',
    action: 'set',
    quantity: 20,
    reason: 'Initial test stock',
    actorEmail: 'admin@lumisole.in',
  });
  assert.equal(setRes.ok, true);
  if (setRes.ok) assert.equal(setRes.newStock, 20);

  // Admin add & reduce checks + negative stock rejection
  const addRes = adjustDemoVariantStock({
    productId: product.id,
    size: 'UK 8',
    action: 'add',
    quantity: 5,
    reason: 'Restock test',
  });
  assert.equal(addRes.ok, true);
  if (addRes.ok) assert.equal(addRes.newStock, 25);

  const reduceRes = adjustDemoVariantStock({
    productId: product.id,
    size: 'UK 8',
    action: 'reduce',
    quantity: 5,
    reason: 'Adjustment test',
  });
  assert.equal(reduceRes.ok, true);
  if (reduceRes.ok) assert.equal(reduceRes.newStock, 20);

  const negRes = adjustDemoVariantStock({
    productId: product.id,
    size: 'UK 8',
    action: 'reduce',
    quantity: 999,
    reason: 'Should fail',
  });
  assert.equal(negRes.ok, false);

  // Reserved quantity protection: cannot reduce or set below reservedQuantity
  const uk8Variant = product.variants.find((v) => v.size === 'UK 8')!;
  uk8Variant.reservedQuantity = 4;
  const belowReservedSet = adjustDemoVariantStock({
    productId: product.id,
    size: 'UK 8',
    action: 'set',
    quantity: 3,
    reason: 'Should fail below reserved',
  });
  assert.equal(belowReservedSet.ok, false);

  const belowReservedReduce = adjustDemoVariantStock({
    productId: product.id,
    size: 'UK 8',
    action: 'reduce',
    quantity: 17,
    reason: 'Should fail below reserved',
  });
  assert.equal(belowReservedReduce.ok, false);
  uk8Variant.reservedQuantity = 0;

  // Specific acceptance sequence: set 10 -> +10 = 20 -> -3 = 17 -> set 25 = 25, then reset to 20
  const s10 = adjustDemoVariantStock({
    productId: product.id,
    size: 'UK 8',
    action: 'set',
    quantity: 10,
    reason: 'Acceptance baseline',
  });
  assert.equal(s10.ok && s10.newStock, 10);

  const plus10 = adjustDemoVariantStock({
    productId: product.id,
    size: 'UK 8',
    action: 'add',
    quantity: 10,
    reason: 'Acceptance add 10',
  });
  assert.equal(plus10.ok && plus10.newStock, 20);

  const minus3 = adjustDemoVariantStock({
    productId: product.id,
    size: 'UK 8',
    action: 'reduce',
    quantity: 3,
    reason: 'Acceptance reduce 3',
  });
  assert.equal(minus3.ok && minus3.newStock, 17);

  const set25 = adjustDemoVariantStock({
    productId: product.id,
    size: 'UK 8',
    action: 'set',
    quantity: 25,
    reason: 'Acceptance set 25',
  });
  assert.equal(set25.ok && set25.newStock, 25);

  const reset20 = adjustDemoVariantStock({
    productId: product.id,
    size: 'UK 8',
    action: 'set',
    quantity: 20,
    reason: 'Reset for order journey',
  });
  assert.equal(reset20.ok && reset20.newStock, 20);

  // 2. Customer orders 2 units of UK 8
  const orderId = `ord-journey-${Date.now()}`;
  const order: Order = {
    id: orderId,
    orderNumber: `LUM-TEST-${Date.now()}`,
    userId: 'cust-1',
    customerName: 'Test Buyer',
    customerEmail: 'buyer@example.com',
    customerMobile: '9876543210',
    shippingAddress: {
      fullName: 'Test Buyer',
      mobile: '9876543210',
      email: 'buyer@example.com',
      houseFlat: '10',
      street: 'MG Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560001',
    },
    items: [
      {
        productId: product.id,
        productName: product.name,
        size: 'UK 8',
        color: product.color,
        unitPrice: product.price,
        quantity: 2,
        imageUrl: product.images[0],
      },
    ],
    subtotal: product.price * 2,
    shippingFee: 0,
    discountAmount: 0,
    totalAmount: product.price * 2,
    paymentMethod: 'cod',
    paymentStatus: 'pending_collection',
    orderStatus: 'Pending',
    createdAt: new Date().toISOString(),
  };

  const deduct1 = deductDemoOrderStock(order.items, order.id);
  assert.equal(deduct1.ok, true);
  addDemoOrder(order);

  // Duplicate deduction with same order ref must NOT deduct twice
  const deduct2 = deductDemoOrderStock(order.items, order.id);
  assert.equal(deduct2.ok, true);

  const uk8AfterOrder = product.variants.find((v) => v.size === 'UK 8')?.stock;
  const uk7AfterOrder = product.variants.find((v) => v.size === 'UK 7')?.stock;
  assert.equal(uk8AfterOrder, 18);
  assert.equal(uk7AfterOrder, uk7Before, 'Other sizes must not be deducted');

  // Insufficient stock rejects order
  const overOrder = deductDemoOrderStock(
    [{ ...order.items[0], quantity: 50 }],
    `ord-over-${Date.now()}`
  );
  assert.equal(overOrder.ok, false);

  // 3. Another customer cannot cancel this order
  const otherCancel = cancelDemoOrderAtomic({
    orderId: order.id,
    actorId: 'cust-2',
    actorRole: 'customer',
    reason: 'Unauthorized attempt',
  });
  assert.equal(otherCancel.ok, false);
  if (!otherCancel.ok) assert.equal(otherCancel.status, 403);

  // 4. Owner customer cancels before dispatch -> stock returns to 20
  const cancel1 = cancelDemoOrderAtomic({
    orderId: order.id,
    actorId: 'cust-1',
    actorEmail: 'buyer@example.com',
    actorRole: 'customer',
    reason: 'Wrong size selected',
  });
  assert.equal(cancel1.ok, true);
  if (cancel1.ok) {
    assert.equal(cancel1.alreadyCancelled, false);
    assert.equal(cancel1.order.orderStatus, 'Cancelled');
  }
  assert.equal(product.variants.find((v) => v.size === 'UK 8')?.stock, 20);

  // 5. Repeated cancellation does NOT restore stock twice
  const cancel2 = cancelDemoOrderAtomic({
    orderId: order.id,
    actorId: 'cust-1',
    actorEmail: 'buyer@example.com',
    actorRole: 'customer',
    reason: 'Repeated click',
  });
  assert.equal(cancel2.ok, true);
  if (cancel2.ok) assert.equal(cancel2.alreadyCancelled, true);
  assert.equal(product.variants.find((v) => v.size === 'UK 8')?.stock, 20);
});

test('Order lifecycle transitions & shipped/delivered cancellation blocks', () => {
  assert.equal(isValidStatusTransition('Pending', 'Confirmed'), true);
  assert.equal(isValidStatusTransition('Cancelled', 'Shipped'), false);
  assert.equal(isValidStatusTransition('Delivered', 'Pending'), false);
  assert.equal(isValidStatusTransition('Shipped', 'Cancelled'), false);

  const products = getDemoProducts();
  const orderId = `ord-shipped-${Date.now()}`;
  addDemoOrder({
    id: orderId,
    orderNumber: `LUM-SHIP-${Date.now()}`,
    userId: 'cust-ship',
    customerName: 'Shipped Buyer',
    customerEmail: 'ship@example.com',
    customerMobile: '9876543210',
    shippingAddress: {
      fullName: 'Shipped Buyer',
      mobile: '9876543210',
      email: 'ship@example.com',
      houseFlat: '1',
      street: 'Park St',
      city: 'Kolkata',
      state: 'WB',
      pinCode: '700016',
    },
    items: [
      {
        productId: products[0].id,
        productName: products[0].name,
        size: 'UK 8',
        color: products[0].color,
        unitPrice: products[0].price,
        quantity: 1,
        imageUrl: products[0].images[0],
      },
    ],
    subtotal: products[0].price,
    shippingFee: 0,
    discountAmount: 0,
    totalAmount: products[0].price,
    paymentMethod: 'cod',
    paymentStatus: 'pending_collection',
    orderStatus: 'Confirmed',
    createdAt: new Date().toISOString(),
  });

  const toShipped = updateDemoOrderLifecycle({
    orderId,
    nextStatus: 'Shipped',
    actorEmail: 'admin@lumisole.in',
  });
  assert.equal(toShipped.ok, true);

  // Customer cannot cancel shipped order
  const shipCancel = cancelDemoOrderAtomic({
    orderId,
    actorId: 'cust-ship',
    actorRole: 'customer',
    reason: 'Changed my mind',
  });
  assert.equal(shipCancel.ok, false);
  if (!shipCancel.ok) assert.equal(shipCancel.status, 409);

  // Invalid transition Shipped -> Cancelled via lifecycle helper
  const invalidTransition = updateDemoOrderLifecycle({
    orderId,
    nextStatus: 'Cancelled',
  });
  assert.equal(invalidTransition.ok, false);

  // Status history recorded
  const history = getDemoOrderStatusHistory().filter((h) => h.orderId === orderId);
  assert.ok(history.length >= 1);
  assert.equal(history[0].newStatus, 'Shipped');

  // Admin can cancel an eligible Confirmed order
  const eligibleId = `ord-admin-cancel-${Date.now()}`;
  addDemoOrder({
    id: eligibleId,
    orderNumber: `LUM-AC-${Date.now()}`,
    userId: 'cust-ac',
    customerName: 'Admin Cancel Buyer',
    customerEmail: 'ac@example.com',
    customerMobile: '9876543210',
    shippingAddress: {
      fullName: 'Admin Cancel Buyer',
      mobile: '9876543210',
      email: 'ac@example.com',
      houseFlat: '1',
      street: 'Park St',
      city: 'Kolkata',
      state: 'WB',
      pinCode: '700016',
    },
    items: [],
    subtotal: 0,
    shippingFee: 0,
    discountAmount: 0,
    totalAmount: 0,
    paymentMethod: 'cod',
    paymentStatus: 'pending_collection',
    orderStatus: 'Confirmed',
    createdAt: new Date().toISOString(),
  });
  const adminCancel = cancelDemoOrderAtomic({
    orderId: eligibleId,
    actorRole: 'admin',
    actorEmail: 'admin@lumisole.in',
    reason: 'Delivery address issue',
  });
  assert.equal(adminCancel.ok, true);
});

test('COD-only mode disables online payments and rejects Razorpay/UPI API requests with 403', async () => {
  const prevFlag = process.env.ENABLE_ONLINE_PAYMENTS;
  delete process.env.ENABLE_ONLINE_PAYMENTS;

  try {
    assert.equal(isOnlinePaymentEnabled(), false);
    assert.deepEqual(getEnabledPaymentMethods(), ['cod']);

    const rzpOrderRes = await createRazorpayOrder(
      new Request('http://localhost/api/payments/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
    );
    assert.equal(rzpOrderRes.status, 403);

    const rzpVerifyRes = await verifyRazorpayPayment(
      new Request('http://localhost/api/payments/razorpay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
    );
    assert.equal(rzpVerifyRes.status, 403);

    const codRouteWithRazorpay = await createCodOrder(
      new Request('http://localhost/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Pratul Kumar',
          mobile: '9876543210',
          email: 'pratul@example.com',
          houseFlat: '42A',
          street: 'Indiranagar 100ft Rd',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560038',
          paymentMethod: 'razorpay',
          items: [{ productId: getDemoProducts()[0].id, size: 'UK 8', quantity: 1 }],
        }),
      })
    );
    assert.equal(codRouteWithRazorpay.status, 403);
  } finally {
    if (prevFlag !== undefined) process.env.ENABLE_ONLINE_PAYMENTS = prevFlag;
  }
});
