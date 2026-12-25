'use client';

import React from 'react';
import { formatINR } from '@/lib/utils/format';
import {
  AdminCard,
  AdminKpiCard,
  AdminPageHeader,
} from '@/components/admin/ui/AdminPrimitives';
import type { Order, Product } from '@/types/ecommerce';

interface AnalyticsClientProps {
  products: Product[];
  orders: Order[];
}

export const AnalyticsClient: React.FC<AnalyticsClientProps> = ({
  products,
  orders,
}) => {
  const nonCancelled = orders.filter((o) => o.orderStatus !== 'Cancelled');
  const cancelled = orders.filter((o) => o.orderStatus === 'Cancelled');
  const grossSales = nonCancelled.reduce((s, o) => s + o.totalAmount, 0);
  const avgOrderValue =
    nonCancelled.length > 0 ? Math.round(grossSales / nonCancelled.length) : 0;

  const codCollected = nonCancelled
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((s, o) => s + o.totalAmount, 0);
  const codPending = nonCancelled
    .filter((o) => o.paymentStatus !== 'paid')
    .reduce((s, o) => s + o.totalAmount, 0);

  const inventoryRetailValue = products.reduce(
    (sum, p) =>
      sum + p.price * p.variants.reduce((vs, v) => vs + v.stock, 0),
    0
  );

  // Cancellation reason breakdown
  const cancelReasons = new Map<string, number>();
  for (const o of cancelled) {
    const r = o.cancellationReason || 'Not specified';
    cancelReasons.set(r, (cancelReasons.get(r) ?? 0) + 1);
  }

  // Product performance
  const perfMap = new Map<string, { name: string; units: number; revenue: number }>();
  for (const o of nonCancelled) {
    for (const it of o.items) {
      const row = perfMap.get(it.productName) ?? {
        name: it.productName,
        units: 0,
        revenue: 0,
      };
      row.units += it.quantity;
      row.revenue += it.unitPrice * it.quantity;
      perfMap.set(it.productName, row);
    }
  }
  const topProducts = Array.from(perfMap.values()).sort((a, b) => b.revenue - a.revenue);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Live Business Intelligence"
        title="Analytics & Reports"
        description="Sales, COD collection, product performance, inventory valuation, and cancellation telemetry from persisted database records."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminKpiCard label="Net Order Revenue" value={formatINR(grossSales)} />
        <AdminKpiCard label="Average Order Value" value={formatINR(avgOrderValue)} />
        <AdminKpiCard label="COD Collected" value={formatINR(codCollected)} />
        <AdminKpiCard
          label="COD Pending Collection"
          value={formatINR(codPending)}
          tone="gold"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <AdminKpiCard
          label="Inventory Retail Value"
          value={formatINR(inventoryRetailValue)}
        />
        <AdminKpiCard
          label="Cancellation Rate"
          value={
            orders.length > 0
              ? `${Math.round((cancelled.length / orders.length) * 100)}%`
              : '0%'
          }
          tone={cancelled.length > 0 ? 'danger' : 'default'}
        />
        <AdminKpiCard label="Total Cancelled Orders" value={cancelled.length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AdminCard className="p-6 space-y-4">
          <h2 className="font-serif text-2xl text-[#44372D] border-b border-[#E6DED1] pb-3">
            Product Performance Report
          </h2>
          {topProducts.length === 0 ? (
            <p className="text-xs text-[#8B8175]">No completed item sales recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#E6DED1]/60 text-xs">
              {topProducts.map((p) => (
                <div key={p.name} className="py-3 flex justify-between">
                  <span className="font-medium text-[#44372D]">{p.name}</span>
                  <span>
                    {p.units} units · <strong>{formatINR(p.revenue)}</strong>
                  </span>
                </div>
              ))}
            </div>
          )}
        </AdminCard>

        <AdminCard className="p-6 space-y-4">
          <h2 className="font-serif text-2xl text-[#44372D] border-b border-[#E6DED1] pb-3">
            Cancellation Reasons Report
          </h2>
          {cancelReasons.size === 0 ? (
            <p className="text-xs text-[#8B8175]">No cancellations recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#E6DED1]/60 text-xs">
              {Array.from(cancelReasons.entries()).map(([reason, count]) => (
                <div key={reason} className="py-3 flex justify-between">
                  <span className="text-[#44372D]">{reason}</span>
                  <span className="font-semibold text-[#9E3B33]">{count} orders</span>
                </div>
              ))}
            </div>
          )}
        </AdminCard>
      </div>
    </div>
  );
};
