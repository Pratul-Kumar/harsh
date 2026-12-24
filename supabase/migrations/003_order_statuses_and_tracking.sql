-- ============================================================================
-- LUMISOLE — Migration 003: Extended Order Fulfillment Statuses
-- Adds 'Processed' and 'In Transit' to orders.order_status check constraint
-- ============================================================================

alter table public.orders
  drop constraint if exists orders_order_status_check;

alter table public.orders
  add constraint orders_order_status_check
  check (
    order_status in (
      'Pending',
      'Confirmed',
      'Processing',
      'Processed',
      'In Transit',
      'Shipped',
      'Delivered',
      'Cancelled'
    )
  );
