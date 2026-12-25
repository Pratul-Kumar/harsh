export type CategorySlug = 'shoes' | 'slippers';
export type GenderSlug = 'men' | 'women' | 'unisex';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Processed'
  | 'In Transit'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'cod' | 'upi' | 'razorpay';
export type PaymentStatus =
  | 'pending'
  | 'pending_collection'
  | 'paid'
  | 'failed'
  | 'refunded';

export interface ProductVariant {
  id?: string;
  size: string;
  colour?: string;
  sku: string;
  stock: number;
  reservedQuantity?: number;
  lowStockThreshold?: number;
  isActive?: boolean;
}

export interface InventoryMovement {
  id: string;
  variantId?: string;
  productId?: string;
  productName: string;
  size: string;
  movementType:
    | 'restock'
    | 'deduction'
    | 'adjustment'
    | 'cancellation_restore'
    | 'initial';
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  referenceType?: string;
  referenceId?: string;
  reason?: string;
  createdByEmail?: string;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  sku?: string;
  name: string;
  category: CategorySlug;
  gender: GenderSlug;
  subcategory: string;
  description: string;
  details: string[];
  images: string[];
  price: number;
  originalPrice?: number;
  discountPercent: number;
  color: string;
  colorHex: string;
  variants: ProductVariant[];
  status: 'active' | 'draft' | 'archived';
  isNewArrival: boolean;
  isBestseller: boolean;
  popularityScore: number;
  isSample: boolean;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  category: CategorySlug;
  image: string;
  color: string;
  size: string;
  price: number;
  originalPrice?: number;
  quantity: number;
  maxStock: number;
}

export interface ShippingAddress {
  fullName: string;
  mobile: string;
  email: string;
  houseFlat: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string | null;
  customerName: string;
  customerEmail: string;
  customerMobile: string;
  shippingAddress: ShippingAddress;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  couponCode?: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  cancellationReason?: string;
  cancelledAt?: string;
  cancelledByRole?: string;
  stockRestored?: boolean;
  codCollectedAt?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  createdAt: string;
}

export interface Coupon {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  description: string;
}
