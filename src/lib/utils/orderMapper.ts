import type {
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingAddress,
} from '@/types/ecommerce';

interface RawOrderItem {
  product_id?: string;
  productId?: string;
  product_name?: string;
  productName?: string;
  size?: string;
  color?: string;
  unit_price?: number;
  unitPrice?: number;
  quantity?: number;
  image_url?: string;
  imageUrl?: string;
}

interface RawOrderRow {
  id?: string;
  order_number?: string;
  orderNumber?: string;
  user_id?: string | null;
  userId?: string | null;
  customer_name?: string;
  customerName?: string;
  customer_email?: string;
  customerEmail?: string;
  customer_mobile?: string;
  customerMobile?: string;
  shipping_address?: ShippingAddress;
  shippingAddress?: ShippingAddress;
  order_items?: RawOrderItem[];
  items?: RawOrderItem[];
  subtotal?: number;
  shipping_fee?: number;
  shippingFee?: number;
  discount_amount?: number;
  discountAmount?: number;
  coupon_code?: string | null;
  couponCode?: string;
  total_amount?: number;
  totalAmount?: number;
  payment_method?: string;
  paymentMethod?: string;
  payment_status?: string;
  paymentStatus?: string;
  order_status?: string;
  orderStatus?: string;
  cancellation_reason?: string | null;
  cancellationReason?: string;
  cancelled_at?: string | null;
  cancelledAt?: string;
  cancelled_by_role?: string | null;
  cancelledByRole?: string;
  stock_restored?: boolean;
  stockRestored?: boolean;
  cod_collected_at?: string | null;
  codCollectedAt?: string;
  created_at?: string;
  createdAt?: string;
}

/**
 * Normalizes either a Supabase snake_case order row or an already-camelCase Order object
 * into a guaranteed-safe Order shape so UI components never crash on missing fields.
 */
export function mapSupabaseOrder(input: unknown): Order {
  const row = (input && typeof input === 'object' ? input : {}) as RawOrderRow;
  const rawItems = Array.isArray(row.order_items)
    ? row.order_items
    : Array.isArray(row.items)
    ? row.items
    : [];

  const items: OrderItem[] = rawItems.map((it) => ({
    productId: String(it.product_id ?? it.productId ?? ''),
    productName: String(it.product_name ?? it.productName ?? 'Footwear Item'),
    size: String(it.size ?? ''),
    color: String(it.color ?? ''),
    unitPrice: Number(it.unit_price ?? it.unitPrice ?? 0),
    quantity: Number(it.quantity ?? 1),
    imageUrl: String(
      it.image_url ?? it.imageUrl ?? '/images/products/shoe-loafer-espresso.jpg'
    ),
  }));

  const shippingAddress: ShippingAddress = row.shipping_address ??
    row.shippingAddress ?? {
      fullName: String(row.customer_name ?? row.customerName ?? ''),
      mobile: String(row.customer_mobile ?? row.customerMobile ?? ''),
      email: String(row.customer_email ?? row.customerEmail ?? ''),
      houseFlat: '',
      street: '',
      city: '',
      state: '',
      pinCode: '',
    };

  return {
    id: String(row.id ?? ''),
    orderNumber: String(row.order_number ?? row.orderNumber ?? 'LUM-ORDER'),
    userId: row.user_id ?? row.userId ?? null,
    customerName: String(row.customer_name ?? row.customerName ?? 'Customer'),
    customerEmail: String(row.customer_email ?? row.customerEmail ?? ''),
    customerMobile: String(row.customer_mobile ?? row.customerMobile ?? ''),
    shippingAddress,
    items,
    subtotal: Number(row.subtotal ?? 0),
    shippingFee: Number(row.shipping_fee ?? row.shippingFee ?? 0),
    discountAmount: Number(row.discount_amount ?? row.discountAmount ?? 0),
    couponCode: row.coupon_code ?? row.couponCode ?? undefined,
    totalAmount: Number(row.total_amount ?? row.totalAmount ?? 0),
    paymentMethod: (row.payment_method ?? row.paymentMethod ?? 'cod') as PaymentMethod,
    paymentStatus: (row.payment_status ?? row.paymentStatus ?? 'pending') as PaymentStatus,
    orderStatus: (row.order_status ?? row.orderStatus ?? 'Pending') as OrderStatus,
    cancellationReason: row.cancellation_reason ?? row.cancellationReason ?? undefined,
    cancelledAt: row.cancelled_at ?? row.cancelledAt ?? undefined,
    cancelledByRole: row.cancelled_by_role ?? row.cancelledByRole ?? undefined,
    stockRestored: Boolean(row.stock_restored ?? row.stockRestored ?? false),
    codCollectedAt: row.cod_collected_at ?? row.codCollectedAt ?? undefined,
    createdAt: String(row.created_at ?? row.createdAt ?? new Date().toISOString()),
  };
}
