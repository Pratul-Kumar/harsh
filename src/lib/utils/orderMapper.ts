import type { Order, OrderItem, OrderStatus, PaymentMethod, PaymentStatus, ShippingAddress } from '@/types/ecommerce';

/**
 * Normalizes either a Supabase snake_case order row or an already-camelCase Order object
 * into a guaranteed-safe Order shape so UI components never crash on missing fields.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapSupabaseOrder(row: any): Order {
  const rawItems = Array.isArray(row?.order_items)
    ? row.order_items
    : Array.isArray(row?.items)
    ? row.items
    : [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: OrderItem[] = rawItems.map((it: any) => ({
    productId: it.product_id ?? it.productId ?? '',
    productName: it.product_name ?? it.productName ?? 'Footwear Item',
    size: it.size ?? '',
    color: it.color ?? '',
    unitPrice: Number(it.unit_price ?? it.unitPrice ?? 0),
    quantity: Number(it.quantity ?? 1),
    imageUrl: it.image_url ?? it.imageUrl ?? '/images/products/shoe-loafer-espresso.jpg',
  }));

  const shippingAddress: ShippingAddress = row?.shipping_address ?? row?.shippingAddress ?? {
    fullName: row?.customer_name ?? row?.customerName ?? '',
    mobile: row?.customer_mobile ?? row?.customerMobile ?? '',
    email: row?.customer_email ?? row?.customerEmail ?? '',
    houseFlat: '',
    street: '',
    city: '',
    state: '',
    pinCode: '',
  };

  return {
    id: String(row?.id ?? ''),
    orderNumber: String(row?.order_number ?? row?.orderNumber ?? 'LUM-ORDER'),
    userId: row?.user_id ?? row?.userId ?? null,
    customerName: String(row?.customer_name ?? row?.customerName ?? 'Customer'),
    customerEmail: String(row?.customer_email ?? row?.customerEmail ?? ''),
    customerMobile: String(row?.customer_mobile ?? row?.customerMobile ?? ''),
    shippingAddress,
    items,
    subtotal: Number(row?.subtotal ?? 0),
    shippingFee: Number(row?.shipping_fee ?? row?.shippingFee ?? 0),
    discountAmount: Number(row?.discount_amount ?? row?.discountAmount ?? 0),
    couponCode: row?.coupon_code ?? row?.couponCode ?? undefined,
    totalAmount: Number(row?.total_amount ?? row?.totalAmount ?? 0),
    paymentMethod: (row?.payment_method ?? row?.paymentMethod ?? 'cod') as PaymentMethod,
    paymentStatus: (row?.payment_status ?? row?.paymentStatus ?? 'pending') as PaymentStatus,
    orderStatus: (row?.order_status ?? row?.orderStatus ?? 'Pending') as OrderStatus,
    createdAt: String(row?.created_at ?? row?.createdAt ?? new Date().toISOString()),
  };
}
