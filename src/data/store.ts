import { SAMPLE_PRODUCTS } from '@/data/products';
import type { Order, OrderStatus, Product } from '@/types/ecommerce';

/**
 * In-memory demonstration store used ONLY when Supabase credentials are not configured.
 * When NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set, API routes use Supabase PostgreSQL.
 */
const globalForStore = globalThis as unknown as {
  __lumisoleProducts?: Product[];
  __lumisoleOrders?: Order[];
  __lumisoleNewsletter?: string[];
};

export function getDemoProducts(): Product[] {
  if (!globalForStore.__lumisoleProducts) {
    globalForStore.__lumisoleProducts = structuredClone(SAMPLE_PRODUCTS);
  }
  return globalForStore.__lumisoleProducts;
}

export function getDemoOrders(): Order[] {
  if (!globalForStore.__lumisoleOrders) {
    globalForStore.__lumisoleOrders = [];
  }
  return globalForStore.__lumisoleOrders;
}

export function addDemoOrder(order: Order): Order {
  const orders = getDemoOrders();
  orders.unshift(order);
  return order;
}

export function updateDemoOrderStatus(orderId: string, status: OrderStatus): Order | null {
  const orders = getDemoOrders();
  const target = orders.find((o) => o.id === orderId || o.orderNumber === orderId);
  if (!target) return null;
  target.orderStatus = status;
  return target;
}

export function addDemoNewsletterEmail(email: string): boolean {
  if (!globalForStore.__lumisoleNewsletter) {
    globalForStore.__lumisoleNewsletter = [];
  }
  const normalized = email.trim().toLowerCase();
  if (!globalForStore.__lumisoleNewsletter.includes(normalized)) {
    globalForStore.__lumisoleNewsletter.push(normalized);
    return true;
  }
  return false;
}
