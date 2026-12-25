'use client';

import React, { useState } from 'react';
import { CheckCircle2, Eye, Search, ShoppingCart } from 'lucide-react';
import { formatINR } from '@/lib/utils/format';
import { isOrderCancellable, isValidStatusTransition } from '@/lib/orders/lifecycle';
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminFeedbackBanner,
  AdminModal,
  AdminPageHeader,
} from '@/components/admin/ui/AdminPrimitives';
import type { Order, OrderStatus } from '@/types/ecommerce';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Processed',
  'In Transit',
  'Shipped',
  'Delivered',
  'Cancelled',
];

interface OrdersClientProps {
  initialOrders: Order[];
  initialNextCursor: string | null;
}

export const OrdersClient: React.FC<OrdersClientProps> = ({
  initialOrders,
  initialNextCursor,
}) => {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [nextCursor, setNextCursor] = useState<string | null>(initialNextCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('Cancelled by administrator');

  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/admin/orders?limit=50&cursor=${encodeURIComponent(nextCursor)}`
      );
      const data = await res.json();
      if (res.ok && Array.isArray(data.orders)) {
        setOrders((prev) => [...prev, ...data.orders]);
        setNextCursor(data.pagination?.nextCursor ?? null);
      }
    } finally {
      setLoadingMore(false);
    }
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, orderStatus: nextStatus }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.order) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      if (detailOrder?.id === orderId) setDetailOrder(data.order);
      setFeedback({ text: `Order updated to ${nextStatus}.` });
    } else {
      setFeedback({ text: data.error || 'Unable to update order status.', isError: true });
    }
  };

  const handleMarkCodCollected = async (orderId: string) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, markCodCollected: true }),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      if (detailOrder?.id === orderId) setDetailOrder(data.order);
      setFeedback({ text: 'Recorded COD collection as paid.' });
    } else {
      setFeedback({ text: data.error || 'Failed to update COD status.', isError: true });
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelTarget) return;
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: cancelTarget.id,
        orderStatus: 'Cancelled',
        cancellationReason: cancelReason.trim() || 'Cancelled by administrator',
      }),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrders((prev) => prev.map((o) => (o.id === cancelTarget.id ? data.order : o)));
      if (detailOrder?.id === cancelTarget.id) setDetailOrder(data.order);
      setFeedback({ text: `Cancelled ${cancelTarget.orderNumber} and restored stock.` });
      setCancelTarget(null);
    } else {
      setFeedback({ text: data.error || 'Unable to cancel order.', isError: true });
    }
  };

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.orderStatus !== statusFilter) return false;
    if (dateFilter && !o.createdAt.startsWith(dateFilter)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (
        !o.orderNumber.toLowerCase().includes(q) &&
        !o.customerName.toLowerCase().includes(q) &&
        !o.customerEmail.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Fulfillment & COD Collections"
        title="Orders Management"
        description="Review COD orders, enforce lifecycle transitions, record cash collection, and cancel eligible orders with stock restoration."
      />

      <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <AdminCard className="p-4 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px] flex items-center gap-2 px-3 py-2 border border-[#E6DED1] rounded-[5px]">
          <Search className="w-3.5 h-3.5 text-[#8B8175]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, customer, or email..."
            className="w-full text-xs focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-[#E6DED1] rounded-[5px] text-xs bg-[#FFFFFF]"
        >
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 border border-[#E6DED1] rounded-[5px] text-xs bg-[#FFFFFF]"
        />
      </AdminCard>

      {filtered.length === 0 ? (
        <AdminEmptyState
          icon={<ShoppingCart className="w-5 h-5" />}
          title="No Matching Orders"
          description="No customer orders match the selected filters."
        />
      ) : (
        <AdminCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F5F1E9]/60 border-b border-[#E6DED1] text-[10px] uppercase tracking-[0.14em] text-[#8B8175]">
                <tr>
                  <th className="p-3.5">Order ID &amp; Date</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Products &amp; Sizes</th>
                  <th className="p-3.5">Total</th>
                  <th className="p-3.5">Payment (COD)</th>
                  <th className="p-3.5">Order Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DED1]/70">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F5F1E9]/35">
                    <td className="p-3.5 whitespace-nowrap">
                      <p className="font-semibold text-[#44372D]">{o.orderNumber}</p>
                      <p className="text-[11px] text-[#8B8175]">
                        {new Date(o.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </td>
                    <td className="p-3.5">
                      <p className="font-medium text-[#44372D]">{o.customerName}</p>
                      <p className="text-[11px] text-[#8B8175]">{o.customerEmail}</p>
                      <p className="text-[11px] text-[#8B8175]">{o.customerMobile}</p>
                    </td>
                    <td className="p-3.5 max-w-xs">
                      {o.items.map((it, idx) => (
                        <p key={idx} className="text-[#44372D]">
                          {it.productName} ({it.color} · {it.size}) × {it.quantity}
                        </p>
                      ))}
                      {o.cancellationReason && (
                        <p className="text-[11px] text-[#9E3B33] mt-1">
                          Cancelled: {o.cancellationReason}
                        </p>
                      )}
                    </td>
                    <td className="p-3.5 font-semibold text-[#44372D] whitespace-nowrap">
                      {formatINR(o.totalAmount)}
                    </td>
                    <td className="p-3.5 whitespace-nowrap space-y-1">
                      <div>
                        <AdminBadge variant={o.paymentStatus === 'paid' ? 'dark' : 'warning'}>
                          {o.paymentMethod.toUpperCase()} ·{' '}
                          {o.paymentStatus === 'paid' ? 'Collected' : 'Pending Collection'}
                        </AdminBadge>
                      </div>
                      {o.paymentMethod === 'cod' &&
                        o.paymentStatus !== 'paid' &&
                        o.orderStatus !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => handleMarkCodCollected(o.id)}
                            className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#44372D] underline hover:text-[#C3A36B]"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Mark Collected
                          </button>
                        )}
                    </td>
                    <td className="p-3.5">
                      <select
                        value={o.orderStatus}
                        onChange={(e) =>
                          handleStatusChange(o.id, e.target.value as OrderStatus)
                        }
                        className="px-2.5 py-1.5 border border-[#E6DED1] rounded-[4px] bg-[#FFFFFF]"
                      >
                        {ORDER_STATUSES.filter((s) =>
                          isValidStatusTransition(o.orderStatus, s)
                        ).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                      <AdminButton size="sm" onClick={() => setDetailOrder(o)}>
                        <Eye className="w-3 h-3" /> Details
                      </AdminButton>
                      {isOrderCancellable(o.orderStatus) && (
                        <AdminButton
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            setCancelTarget(o);
                            setCancelReason('Cancelled by administrator');
                          }}
                        >
                          Cancel
                        </AdminButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {nextCursor && (
            <div className="p-4 border-t border-[#E6DED1] text-center">
              <AdminButton onClick={handleLoadMore} disabled={loadingMore}>
                {loadingMore ? 'Loading...' : 'Load More Orders'}
              </AdminButton>
            </div>
          )}
        </AdminCard>
      )}

      {/* Order Details Modal */}
      <AdminModal
        open={Boolean(detailOrder)}
        onClose={() => setDetailOrder(null)}
        eyebrow="Order Details"
        title={detailOrder?.orderNumber ?? ''}
      >
        {detailOrder && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F5F1E9]/60 p-4 rounded-[5px] border border-[#E6DED1]">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8175]">Customer</p>
                <p className="font-semibold text-[#44372D] mt-0.5">{detailOrder.customerName}</p>
                <p>{detailOrder.customerEmail}</p>
                <p>{detailOrder.customerMobile}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8175]">Shipping Address</p>
                <p className="text-[#44372D] mt-0.5">
                  {detailOrder.shippingAddress.houseFlat}, {detailOrder.shippingAddress.street}
                </p>
                <p>
                  {detailOrder.shippingAddress.city}, {detailOrder.shippingAddress.state} –{' '}
                  {detailOrder.shippingAddress.pinCode}
                </p>
              </div>
            </div>
            <div className="divide-y divide-[#E6DED1] border border-[#E6DED1] rounded-[5px]">
              {detailOrder.items.map((it, idx) => (
                <div key={idx} className="p-3 flex justify-between items-center">
                  <div>
                    <p className="font-medium text-[#44372D]">{it.productName}</p>
                    <p className="text-[#8B8175]">
                      {it.color} · {it.size} × {it.quantity}
                    </p>
                  </div>
                  <span className="font-semibold">{formatINR(it.unitPrice * it.quantity)}</span>
                </div>
              ))}
            </div>
            {detailOrder.cancellationReason && (
              <div className="p-3 bg-[#9E3B33]/10 border border-[#9E3B33]/30 text-[#9E3B33] rounded-[5px]">
                <strong>Cancellation Reason:</strong> {detailOrder.cancellationReason} (Stock
                Restored: {detailOrder.stockRestored ? 'Yes' : 'No'})
              </div>
            )}
          </div>
        )}
      </AdminModal>

      {/* Cancel Order Confirmation Modal */}
      <AdminModal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        eyebrow="Confirm Order Cancellation"
        title={cancelTarget ? `Cancel ${cancelTarget.orderNumber}` : 'Cancel Order'}
        maxWidth="max-w-md"
      >
        {cancelTarget && (
          <div className="space-y-4 text-xs">
            <p className="text-[#8B8175]">
              This will cancel the order atomically and restore deducted stock for all items.
            </p>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                Cancellation Reason
              </label>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <AdminButton onClick={() => setCancelTarget(null)}>Keep Order</AdminButton>
              <AdminButton variant="danger" onClick={handleCancelOrder}>
                Confirm Cancel &amp; Restore Stock
              </AdminButton>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
};
