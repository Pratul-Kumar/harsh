import { getDemoOrders, getDemoProducts } from '@/data/store';
import {
  getCancellationBlockMessage,
  isOrderCancellable,
  isValidStatusTransition,
} from '@/lib/orders/lifecycle';
import type {
  InventoryMovement,
  Order,
  OrderItem,
  OrderStatus,
} from '@/types/ecommerce';

export interface OrderStatusHistoryEntry {
  id: string;
  orderId: string;
  previousStatus: OrderStatus | null;
  newStatus: OrderStatus;
  changedByEmail?: string;
  note?: string;
  createdAt: string;
}

const globalForInventory = globalThis as unknown as {
  __lumisoleMovements?: InventoryMovement[];
  __lumisoleOrderHistory?: OrderStatusHistoryEntry[];
  __lumisoleProcessedOrderRefs?: Set<string>;
  __lumisoleRestoredOrderRefs?: Set<string>;
};

export function getDemoInventoryMovements(): InventoryMovement[] {
  if (!globalForInventory.__lumisoleMovements) {
    globalForInventory.__lumisoleMovements = [];
  }
  return globalForInventory.__lumisoleMovements;
}

export function getDemoOrderStatusHistory(): OrderStatusHistoryEntry[] {
  if (!globalForInventory.__lumisoleOrderHistory) {
    globalForInventory.__lumisoleOrderHistory = [];
  }
  return globalForInventory.__lumisoleOrderHistory;
}

function getProcessedRefs(): Set<string> {
  if (!globalForInventory.__lumisoleProcessedOrderRefs) {
    globalForInventory.__lumisoleProcessedOrderRefs = new Set();
  }
  return globalForInventory.__lumisoleProcessedOrderRefs;
}

function getRestoredRefs(): Set<string> {
  if (!globalForInventory.__lumisoleRestoredOrderRefs) {
    globalForInventory.__lumisoleRestoredOrderRefs = new Set();
  }
  return globalForInventory.__lumisoleRestoredOrderRefs;
}

export function recordDemoStatusHistory(entry: Omit<OrderStatusHistoryEntry, 'id' | 'createdAt'>) {
  getDemoOrderStatusHistory().unshift({
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  });
}

export function adjustDemoVariantStock(params: {
  productId: string;
  size: string;
  action: 'add' | 'reduce' | 'set' | 'threshold';
  quantity?: number;
  lowStockThreshold?: number;
  reason: string;
  actorEmail?: string;
}): { ok: true; newStock: number; lowStockThreshold: number } | { ok: false; error: string } {
  const products = getDemoProducts();
  const product = products.find((p) => p.id === params.productId);
  if (!product) {
    return { ok: false, error: 'Product not found.' };
  }
  const variant = product.variants.find((v) => v.size === params.size);
  if (!variant) {
    return { ok: false, error: `Variant size ${params.size} not found.` };
  }

  const reserved = variant.reservedQuantity ?? 0;
  const threshold = variant.lowStockThreshold ?? 5;

  if (params.action === 'threshold') {
    const nextThreshold = Math.max(0, Math.floor(params.lowStockThreshold ?? threshold));
    variant.lowStockThreshold = nextThreshold;
    return { ok: true, newStock: variant.stock, lowStockThreshold: nextThreshold };
  }

  const qty = Math.floor(params.quantity ?? 0);
  if (!Number.isFinite(qty) || qty < 0) {
    return { ok: false, error: 'Quantity must be zero or greater.' };
  }

  const prev = variant.stock;
  let next = prev;
  let movementType: InventoryMovement['movementType'] = 'adjustment';
  let delta = 0;

  if (params.action === 'add') {
    if (qty <= 0) return { ok: false, error: 'Quantity to add must be greater than zero.' };
    next = prev + qty;
    delta = qty;
    movementType = 'restock';
  } else if (params.action === 'reduce') {
    if (qty <= 0) return { ok: false, error: 'Quantity to reduce must be greater than zero.' };
    next = prev - qty;
    delta = -qty;
    movementType = 'adjustment';
  } else if (params.action === 'set') {
    next = qty;
    delta = next - prev;
    movementType = 'adjustment';
  }

  if (next < 0) {
    return { ok: false, error: 'Stock cannot be negative.' };
  }
  if (next < reserved) {
    return { ok: false, error: `Stock cannot be less than reserved quantity (${reserved}).` };
  }

  variant.stock = next;

  getDemoInventoryMovements().unshift({
    id: crypto.randomUUID(),
    productId: product.id,
    productName: product.name,
    size: variant.size,
    movementType,
    quantity: delta,
    previousQuantity: prev,
    newQuantity: next,
    referenceType: 'manual',
    reason: params.reason,
    createdByEmail: params.actorEmail,
    createdAt: new Date().toISOString(),
  });

  return { ok: true, newStock: next, lowStockThreshold: variant.lowStockThreshold ?? 5 };
}

export function deductDemoOrderStock(
  items: OrderItem[],
  orderRef: string
): { ok: true } | { ok: false; error: string } {
  const processed = getProcessedRefs();
  if (processed.has(orderRef)) {
    return { ok: true };
  }

  const products = getDemoProducts();
  // First pass: validate all variants & stock atomically before mutating anything
  const targets: Array<{
    productId: string;
    productName: string;
    variant: (typeof products)[number]['variants'][number];
    qty: number;
  }> = [];

  for (const item of items) {
    const product = products.find((p) => p.id === item.productId || p.name === item.productName);
    if (!product) {
      return { ok: false, error: `Product not found: ${item.productName}` };
    }
    const variant = product.variants.find((v) => v.size === item.size);
    if (!variant) {
      return { ok: false, error: `Size ${item.size} not found for ${product.name}.` };
    }
    const available = variant.stock - (variant.reservedQuantity ?? 0);
    if (available < item.quantity) {
      return {
        ok: false,
        error: `Insufficient stock for ${product.name} (${item.size}). Available: ${available}.`,
      };
    }
    targets.push({
      productId: product.id,
      productName: product.name,
      variant,
      qty: item.quantity,
    });
  }

  // Second pass: apply deductions and write movements
  for (const t of targets) {
    const prev = t.variant.stock;
    t.variant.stock = prev - t.qty;
    getDemoInventoryMovements().unshift({
      id: crypto.randomUUID(),
      productId: t.productId,
      productName: t.productName,
      size: t.variant.size,
      movementType: 'deduction',
      quantity: -t.qty,
      previousQuantity: prev,
      newQuantity: t.variant.stock,
      referenceType: 'order',
      referenceId: orderRef,
      reason: 'COD order placement',
      createdAt: new Date().toISOString(),
    });
  }

  processed.add(orderRef);
  return { ok: true };
}

export function cancelDemoOrderAtomic(params: {
  orderId: string;
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole: 'customer' | 'admin';
  reason: string;
}):
  | { ok: true; order: Order; alreadyCancelled: boolean }
  | { ok: false; status: 403 | 404 | 409; error: string } {
  const orders = getDemoOrders();
  const order = orders.find((o) => o.id === params.orderId || o.orderNumber === params.orderId);
  if (!order) {
    return { ok: false, status: 404, error: 'Order not found.' };
  }

  if (
    params.actorRole !== 'admin' &&
    (!order.userId || !params.actorId || order.userId !== params.actorId)
  ) {
    return {
      ok: false,
      status: 403,
      error: 'You are not authorized to cancel this order.',
    };
  }

  if (order.orderStatus === 'Cancelled') {
    return { ok: true, order, alreadyCancelled: true };
  }

  if (!isOrderCancellable(order.orderStatus)) {
    return {
      ok: false,
      status: 409,
      error: getCancellationBlockMessage(order.orderStatus),
    };
  }

  const restoredRefs = getRestoredRefs();
  if (!order.stockRestored && !restoredRefs.has(order.id)) {
    const products = getDemoProducts();
    for (const item of order.items) {
      const product = products.find(
        (p) => p.id === item.productId || p.name === item.productName
      );
      const variant = product?.variants.find((v) => v.size === item.size);
      if (product && variant) {
        const prev = variant.stock;
        variant.stock = prev + item.quantity;
        getDemoInventoryMovements().unshift({
          id: crypto.randomUUID(),
          productId: product.id,
          productName: product.name,
          size: variant.size,
          movementType: 'cancellation_restore',
          quantity: item.quantity,
          previousQuantity: prev,
          newQuantity: variant.stock,
          referenceType: 'cancellation',
          referenceId: order.id,
          reason: params.reason,
          createdByEmail: params.actorEmail ?? undefined,
          createdAt: new Date().toISOString(),
        });
      }
    }
    restoredRefs.add(order.id);
    order.stockRestored = true;
  }

  const prevStatus = order.orderStatus;
  order.orderStatus = 'Cancelled';
  order.cancellationReason = params.reason;
  order.cancelledAt = new Date().toISOString();
  order.cancelledByRole = params.actorRole;

  recordDemoStatusHistory({
    orderId: order.id,
    previousStatus: prevStatus,
    newStatus: 'Cancelled',
    changedByEmail: params.actorEmail ?? undefined,
    note: params.reason,
  });

  return { ok: true, order, alreadyCancelled: false };
}

export function updateDemoOrderLifecycle(params: {
  orderId: string;
  nextStatus?: OrderStatus;
  markCodCollected?: boolean;
  actorEmail?: string;
}):
  | { ok: true; order: Order }
  | { ok: false; status: 400 | 404; error: string } {
  const order = getDemoOrders().find(
    (o) => o.id === params.orderId || o.orderNumber === params.orderId
  );
  if (!order) {
    return { ok: false, status: 404, error: 'Order not found.' };
  }

  if (params.nextStatus && params.nextStatus !== order.orderStatus) {
    if (!isValidStatusTransition(order.orderStatus, params.nextStatus)) {
      return {
        ok: false,
        status: 400,
        error: `Cannot transition order from ${order.orderStatus} to ${params.nextStatus}.`,
      };
    }
    const prev = order.orderStatus;
    order.orderStatus = params.nextStatus;
    recordDemoStatusHistory({
      orderId: order.id,
      previousStatus: prev,
      newStatus: params.nextStatus,
      changedByEmail: params.actorEmail,
    });
  }

  if (params.markCodCollected) {
    order.paymentStatus = 'paid';
    order.codCollectedAt = new Date().toISOString();
  }

  return { ok: true, order };
}
