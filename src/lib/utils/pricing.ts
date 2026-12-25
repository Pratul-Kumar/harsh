import { SAMPLE_COUPONS } from '@/data/products';
import { calculateShipping } from '@/lib/utils/format';
import type { Coupon, OrderItem, Product } from '@/types/ecommerce';

export interface RequestedLineItem {
  productId: string;
  size: string;
  quantity: number;
}

export interface CalculatedOrder {
  orderItems: OrderItem[];
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  appliedCouponCode?: string;
  totalAmount: number;
}

export function calculateAuthoritativeOrder(params: {
  requestedItems: RequestedLineItem[];
  catalogue: Product[];
  couponCode?: string;
  coupons?: Coupon[];
}): { ok: true; data: CalculatedOrder } | { ok: false; error: string } {
  const { requestedItems, catalogue, couponCode, coupons = SAMPLE_COUPONS } = params;

  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    return { ok: false, error: 'Your shopping bag is empty.' };
  }

  const orderItems: OrderItem[] = [];
  let subtotal = 0;

  for (const item of requestedItems) {
    const product = catalogue.find((p) => p.id === item.productId || p.slug === item.productId);
    if (!product || product.status !== 'active') {
      return { ok: false, error: `Product not available: ${item.productId}` };
    }

    const variant = product.variants.find((v) => v.size === item.size);
    const qty = Math.floor(Number(item.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 10) {
      return { ok: false, error: `Invalid quantity for ${product.name}.` };
    }

    if (!variant || variant.stock < qty) {
      return {
        ok: false,
        error: `${product.name} (${item.size}) does not have enough stock.`,
      };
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
  if (typeof couponCode === 'string' && couponCode.trim()) {
    const normalized = couponCode.trim().toUpperCase();
    const coupon = coupons.find((c) => c.code === normalized);
    if (coupon && subtotal >= coupon.minOrderAmount) {
      appliedCouponCode = coupon.code;
      discountAmount =
        coupon.discountType === 'percentage'
          ? Math.round((subtotal * coupon.discountValue) / 100)
          : Math.min(coupon.discountValue, subtotal);
    }
  }

  const totalAmount = Math.max(0, subtotal + shippingFee - discountAmount);

  return {
    ok: true,
    data: {
      orderItems,
      subtotal,
      shippingFee,
      discountAmount,
      appliedCouponCode,
      totalAmount,
    },
  };
}
