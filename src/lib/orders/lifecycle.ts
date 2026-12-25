import type { OrderStatus } from '@/types/ecommerce';

export const CANCELLATION_REASONS = [
  'Ordered by mistake',
  'Wrong size selected',
  'Wrong product selected',
  'Delivery address issue',
  'Changed my mind',
  'Other',
] as const;

export type CancellationReason = (typeof CANCELLATION_REASONS)[number];

export const CANCELLABLE_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'Pending',
  'Confirmed',
  'Processing',
  'Processed',
]);

export const VALID_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Pending: ['Confirmed', 'Processing', 'Cancelled'],
  Confirmed: ['Processing', 'Processed', 'Shipped', 'Cancelled'],
  Processing: ['Processed', 'Shipped', 'In Transit', 'Cancelled'],
  Processed: ['Shipped', 'In Transit', 'Cancelled'],
  'In Transit': ['Shipped', 'Delivered'],
  Shipped: ['In Transit', 'Delivered'],
  Delivered: [],
  Cancelled: [],
};

export function isOrderCancellable(status: OrderStatus): boolean {
  return CANCELLABLE_STATUSES.has(status);
}

export function isValidStatusTransition(
  currentStatus: OrderStatus,
  nextStatus: OrderStatus
): boolean {
  if (currentStatus === nextStatus) return true;
  const allowed = VALID_STATUS_TRANSITIONS[currentStatus] ?? [];
  return allowed.includes(nextStatus);
}

export function getCancellationBlockMessage(status: OrderStatus): string {
  if (status === 'Shipped' || status === 'In Transit') {
    return 'This order has already been dispatched and cannot be cancelled online. Please contact LUMISOLE Client Care for delivery assistance.';
  }
  if (status === 'Delivered') {
    return 'Delivered orders cannot be cancelled. Please refer to our Return & Exchange Policy or contact LUMISOLE Client Care.';
  }
  if (status === 'Cancelled') {
    return 'This order has already been cancelled.';
  }
  return 'This order is not eligible for cancellation.';
}
