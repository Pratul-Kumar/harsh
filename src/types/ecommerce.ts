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
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface ProductVariant {
  size: string;
  sku: string;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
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
