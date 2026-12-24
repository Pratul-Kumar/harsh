import { NextResponse } from 'next/server';
import { checkoutSchema } from '@/lib/validations/schemas';
import { SAMPLE_COUPONS } from '@/data/products';
import { calculateShipping, generateOrderNumber } from '@/lib/utils/format';
import { addDemoOrder, getDemoOrders, getDemoProducts } from '@/data/store';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { sendOrderNotificationEmails } from '@/lib/email/orderEmails';
import { mapSupabaseOrder } from '@/lib/utils/orderMapper';
import type { Order, OrderItem } from '@/types/ecommerce';

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ orders: (data ?? []).map(mapSupabaseOrder) });
  }

  return NextResponse.json({ orders: getDemoOrders(), configured: false });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid checkout details' },
        { status: 400 }
      );
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: 'Your shopping bag is empty.' },
        { status: 400 }
      );
    }

    const catalogue = getDemoProducts();
    const orderItems: OrderItem[] = [];
    let subtotal = 0;

    for (const item of rawItems) {
      const product = catalogue.find((p) => p.id === item.productId);
      if (!product) {
        return NextResponse.json(
          { error: `Product not found: ${item.productId}` },
          { status: 400 }
        );
      }
      const variant = product.variants.find((v) => v.size === item.size);
      const qty = Math.max(1, Math.min(Number(item.quantity) || 1, 10));
      if (!variant || variant.stock < qty) {
        return NextResponse.json(
          { error: `${product.name} (${item.size}) does not have enough stock.` },
          { status: 400 }
        );
      }

      subtotal += product.price * qty;
      orderItems.push({
        productId: product.id,
        productName: product.name,
        size: variant.size,
        color: product.color,
        unitPrice: product.price,
        quantity: qty,
        imageUrl: product.images[0],
      });
    }

    const shippingFee = calculateShipping(subtotal);

    let discountAmount = 0;
    let appliedCouponCode: string | undefined;
    if (typeof body.couponCode === 'string' && body.couponCode.trim()) {
      const coupon = SAMPLE_COUPONS.find(
        (c) => c.code === body.couponCode.trim().toUpperCase()
      );
      if (coupon && subtotal >= coupon.minOrderAmount) {
        appliedCouponCode = coupon.code;
        discountAmount =
          coupon.discountType === 'percentage'
            ? Math.round((subtotal * coupon.discountValue) / 100)
            : Math.min(coupon.discountValue, subtotal);
      }
    }

    const totalAmount = Math.max(0, subtotal + shippingFee - discountAmount);

    if (parsed.data.paymentMethod !== 'cod') {
      return NextResponse.json(
        {
          error:
            'Online / UPI payments must be created via /api/payments/razorpay/order and verified cryptographically.',
        },
        { status: 400 }
      );
    }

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

      const { data: insertedOrder, error: orderErr } = await admin
        .from('orders')
        .insert({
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
        })
        .select('id')
        .single();

      if (orderErr) {
        return NextResponse.json({ error: orderErr.message }, { status: 500 });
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
        return NextResponse.json({ error: itemsErr.message }, { status: 500 });
      }

      order.id = insertedOrder.id;
      order.userId = user?.id ?? null;
    } else {
      addDemoOrder(order);
    }

    const emailStatus = await sendOrderNotificationEmails(order);

    return NextResponse.json({ order, emailStatus }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to create order' }, { status: 400 });
  }
}
