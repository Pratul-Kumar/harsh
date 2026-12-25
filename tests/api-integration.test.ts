import test from 'node:test';
import assert from 'node:assert/strict';
import { POST as createCodOrder } from '../src/app/api/orders/route';
import { POST as createRazorpayOrder } from '../src/app/api/payments/razorpay/order/route';
import { POST as verifyRazorpayPayment } from '../src/app/api/payments/razorpay/verify/route';
import { POST as adminCreateProduct } from '../src/app/api/admin/products/route';
import { GET as adminGetOrders } from '../src/app/api/admin/orders/route';
import { POST as adminUpload } from '../src/app/api/admin/upload/route';
import {
  GET as adminGetInventory,
  POST as adminAdjustInventory,
} from '../src/app/api/admin/inventory/route';
import { GET as adminGetCategories } from '../src/app/api/admin/categories/route';
import { GET as adminGetCustomers } from '../src/app/api/admin/customers/route';
import { GET as adminGetCoupons } from '../src/app/api/admin/coupons/route';
import { GET as adminGetReviews } from '../src/app/api/admin/reviews/route';
import {
  GET as adminGetSettings,
  PUT as adminPutSettings,
} from '../src/app/api/admin/settings/route';
import {
  GET as adminGetPermissions,
  PATCH as adminPatchPermissions,
} from '../src/app/api/admin/permissions/route';
import { SAMPLE_PRODUCTS } from '../src/data/products';

test('POST /api/orders rejects invalid checkout payload with 400 and rejects non-COD paymentMethod', async () => {
  const badReq = new Request('http://localhost/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName: 'A' }),
  });
  const badRes = await createCodOrder(badReq);
  assert.equal(badRes.status, 400);

  const nonCodReq = new Request('http://localhost/api/orders', {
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
      items: [{ productId: SAMPLE_PRODUCTS[0].id, size: 'UK 8', quantity: 1 }],
    }),
  });
  const nonCodRes = await createCodOrder(nonCodReq);
  assert.equal(nonCodRes.status, 403);
});

test('POST /api/payments/razorpay/order and /verify return 503 when enabled but unconfigured', async () => {
  const prevFlag = process.env.ENABLE_ONLINE_PAYMENTS;
  const prevId = process.env.RAZORPAY_KEY_ID;
  const prevSecret = process.env.RAZORPAY_KEY_SECRET;
  process.env.ENABLE_ONLINE_PAYMENTS = 'true';
  delete process.env.RAZORPAY_KEY_ID;
  delete process.env.RAZORPAY_KEY_SECRET;

  try {
    const orderRes = await createRazorpayOrder(
      new Request('http://localhost/api/payments/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
    );
    assert.equal(orderRes.status, 503);

    const verifyRes = await verifyRazorpayPayment(
      new Request('http://localhost/api/payments/razorpay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
    );
    assert.equal(verifyRes.status, 503);
  } finally {
    if (prevFlag === undefined) delete process.env.ENABLE_ONLINE_PAYMENTS;
    else process.env.ENABLE_ONLINE_PAYMENTS = prevFlag;
    if (prevId !== undefined) process.env.RAZORPAY_KEY_ID = prevId;
    if (prevSecret !== undefined) process.env.RAZORPAY_KEY_SECRET = prevSecret;
  }
});

test('Admin endpoints fail closed (401/503) without authenticated admin session', async () => {
  const prodRes = await adminCreateProduct(
    new Request('http://localhost/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Unauthorized Shoe' }),
    })
  );
  assert.ok(prodRes.status === 401 || prodRes.status === 503);

  const ordersRes = await adminGetOrders(
    new Request('http://localhost/api/admin/orders')
  );
  assert.ok(ordersRes.status === 401 || ordersRes.status === 503);

  const uploadRes = await adminUpload(
    new Request('http://localhost/api/admin/upload', {
      method: 'POST',
      body: new FormData(),
    })
  );
  assert.ok(uploadRes.status === 401 || uploadRes.status === 503);

  const invGetRes = await adminGetInventory();
  assert.ok(invGetRes.status === 401 || invGetRes.status === 503);

  const invPostRes = await adminAdjustInventory(
    new Request('http://localhost/api/admin/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: SAMPLE_PRODUCTS[0].id,
        size: 'UK 8',
        action: 'add',
        quantity: 10,
        reason: 'Unauthorized attempt',
      }),
    })
  );
  assert.ok(invPostRes.status === 401 || invPostRes.status === 503);

  const catRes = await adminGetCategories();
  assert.ok(catRes.status === 401 || catRes.status === 503);

  const custRes = await adminGetCustomers(new Request('http://localhost/api/admin/customers'));
  assert.ok(custRes.status === 401 || custRes.status === 503);

  const coupRes = await adminGetCoupons();
  assert.ok(coupRes.status === 401 || coupRes.status === 503);

  const revRes = await adminGetReviews();
  assert.ok(revRes.status === 401 || revRes.status === 503);

  const setGetRes = await adminGetSettings(new Request('http://localhost/api/admin/settings'));
  assert.ok(setGetRes.status === 401 || setGetRes.status === 503);

  const setPutRes = await adminPutSettings(
    new Request('http://localhost/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ scope: 'store_public', settings: {} }),
    })
  );
  assert.ok(setPutRes.status === 401 || setPutRes.status === 503);

  const permGetRes = await adminGetPermissions();
  assert.ok(permGetRes.status === 401 || permGetRes.status === 503);

  const permPatchRes = await adminPatchPermissions(
    new Request('http://localhost/api/admin/permissions', {
      method: 'PATCH',
      body: JSON.stringify({ userId: 'u1', role: 'admin' }),
    })
  );
  assert.ok(permPatchRes.status === 401 || permPatchRes.status === 503);
});
