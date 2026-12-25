'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, AlertTriangle } from 'lucide-react';
import { formatINR } from '@/lib/utils/format';
import {
  AdminBadge,
  AdminCard,
  AdminKpiCard,
  AdminPageHeader,
} from '@/components/admin/ui/AdminPrimitives';
import type { InventoryMovement, Order, Product } from '@/types/ecommerce';

interface OverviewClientProps {
  products: Product[];
  orders: Order[];
  totalCustomers: number;
  movements: InventoryMovement[];
}

export const OverviewClient: React.FC<OverviewClientProps> = ({
  products,
  orders,
  totalCustomers,
  movements,
}) => {
  const activeProducts = products.filter((p) => p.status === 'active').length;
  const pendingOrders = orders.filter((o) => o.orderStatus === 'Pending').length;
  const processingOrders = orders.filter((o) =>
    ['Confirmed', 'Processing', 'Processed'].includes(o.orderStatus)
  ).length;
  const shippedOrders = orders.filter((o) =>
    ['Shipped', 'In Transit'].includes(o.orderStatus)
  ).length;
  const deliveredOrders = orders.filter((o) => o.orderStatus === 'Delivered').length;
  const cancelledOrders = orders.filter((o) => o.orderStatus === 'Cancelled').length;

  const allVariants = products.flatMap((p) =>
    p.variants.map((v) => ({
      productName: p.name,
      productSlug: p.slug,
      size: v.size,
      colour: v.colour ?? p.color,
      sku: v.sku,
      stock: v.stock,
      threshold: v.lowStockThreshold ?? 5,
    }))
  );
  const totalInventoryUnits = allVariants.reduce((s, v) => s + v.stock, 0);
  const lowStockVariants = allVariants.filter(
    (v) => v.stock > 0 && v.stock <= v.threshold
  );
  const outOfStockVariants = allVariants.filter((v) => v.stock === 0);

  const pendingCodAmount = orders
    .filter(
      (o) =>
        o.paymentMethod === 'cod' &&
        o.paymentStatus !== 'paid' &&
        o.orderStatus !== 'Cancelled'
    )
    .reduce((s, o) => s + o.totalAmount, 0);

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'Cancelled')
    .reduce((s, o) => s + o.totalAmount, 0);

  // Best-selling calculation from actual non-cancelled order_items
  const salesMap = new Map<string, { name: string; units: number; revenue: number }>();
  for (const o of orders) {
    if (o.orderStatus === 'Cancelled') continue;
    for (const it of o.items) {
      const prev = salesMap.get(it.productName) ?? {
        name: it.productName,
        units: 0,
        revenue: 0,
      };
      prev.units += it.quantity;
      prev.revenue += it.unitPrice * it.quantity;
      salesMap.set(it.productName, prev);
    }
  }
  const topSellers = Array.from(salesMap.values())
    .sort((a, b) => b.units - a.units)
    .slice(0, 5);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Operational Overview"
        title="LUMISOLE Flagship Console"
        description="Real-time operational telemetry across catalogue, variant inventory, COD collections, and customer orders."
        actions={
          <>
            <Link
              href="/admin/products"
              className="px-4 py-2 rounded-[5px] bg-[#44372D] text-[#F5F1E9] text-[11px] uppercase tracking-[0.15em] font-semibold hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors"
            >
              Manage Products
            </Link>
            <Link
              href="/admin/inventory"
              className="px-4 py-2 rounded-[5px] border border-[#E6DED1] bg-[#FFFFFF] text-[#44372D] text-[11px] uppercase tracking-[0.15em] font-semibold hover:border-[#44372D] transition-colors"
            >
              Adjust Stock
            </Link>
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <AdminKpiCard
          label="Gross Order Revenue"
          value={formatINR(totalRevenue)}
          hint={`${orders.length - cancelledOrders} non-cancelled orders`}
        />
        <AdminKpiCard
          label="Pending COD Collections"
          value={formatINR(pendingCodAmount)}
          tone="gold"
          hint="Payable upon delivery"
        />
        <AdminKpiCard
          label="Total Products"
          value={products.length}
          hint={`${activeProducts} active · ${products.length - activeProducts} draft/archived`}
        />
        <AdminKpiCard
          label="Total Customers"
          value={totalCustomers}
          hint="Registered customer profiles"
        />
      </div>

      {/* Fulfillment & Inventory KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <AdminKpiCard label="Total Orders" value={orders.length} />
        <AdminKpiCard label="Pending" value={pendingOrders} tone="gold" />
        <AdminKpiCard label="Processing" value={processingOrders} />
        <AdminKpiCard label="Shipped" value={shippedOrders} />
        <AdminKpiCard label="Delivered" value={deliveredOrders} />
        <AdminKpiCard label="Cancelled" value={cancelledOrders} tone="danger" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <AdminKpiCard
          label="Total Inventory Units"
          value={totalInventoryUnits}
          hint={`Across ${allVariants.length} size/colour variants`}
        />
        <AdminKpiCard
          label="Low Stock Variants"
          value={lowStockVariants.length}
          tone={lowStockVariants.length > 0 ? 'gold' : 'default'}
          hint="At or below threshold"
        />
        <AdminKpiCard
          label="Out-of-Stock Variants"
          value={outOfStockVariants.length}
          tone={outOfStockVariants.length > 0 ? 'danger' : 'default'}
          hint="Requires replenishment"
        />
      </div>

      {/* Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <AdminCard className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E6DED1] pb-3">
            <h2 className="font-serif text-2xl text-[#44372D]">Recent Orders</h2>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.14em] text-[#C3A36B] hover:text-[#44372D] font-semibold"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs text-[#8B8175] py-4">No orders placed yet.</p>
          ) : (
            <div className="divide-y divide-[#E6DED1]/60 text-xs">
              {orders.slice(0, 6).map((o) => (
                <div key={o.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#44372D] truncate">{o.orderNumber}</p>
                    <p className="text-[#8B8175] truncate">
                      {o.customerName} · {new Date(o.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <AdminBadge
                      variant={
                        o.orderStatus === 'Cancelled'
                          ? 'danger'
                          : o.orderStatus === 'Delivered'
                          ? 'dark'
                          : 'gold'
                      }
                    >
                      {o.orderStatus}
                    </AdminBadge>
                    <span className="font-semibold text-[#44372D]">
                      {formatINR(o.totalAmount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminCard>

        {/* Low-Stock Alerts */}
        <AdminCard className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E6DED1] pb-3">
            <h2 className="font-serif text-2xl text-[#44372D]">Low-Stock Alerts</h2>
            <Link
              href="/admin/inventory?lowStock=true"
              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.14em] text-[#C3A36B] hover:text-[#44372D] font-semibold"
            >
              Manage Stock <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {lowStockVariants.length === 0 && outOfStockVariants.length === 0 ? (
            <p className="text-xs text-[#8B8175] py-4">
              All product variants are currently healthy above their thresholds.
            </p>
          ) : (
            <div className="divide-y divide-[#E6DED1]/60 text-xs">
              {[...outOfStockVariants, ...lowStockVariants].slice(0, 6).map((v) => (
                <div
                  key={`${v.sku}-${v.size}-${v.colour}`}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#44372D] truncate">
                      {v.productName} ({v.colour} · {v.size})
                    </p>
                    <p className="text-[#8B8175]">SKU: {v.sku}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                      v.stock === 0 ? 'text-[#9E3B33]' : 'text-[#8C6D3F]'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {v.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </AdminCard>

        {/* Best-Selling Products (from real order items) */}
        <AdminCard className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E6DED1] pb-3">
            <h2 className="font-serif text-2xl text-[#44372D]">Top Performing Footwear</h2>
            <Link
              href="/admin/analytics"
              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.14em] text-[#C3A36B] hover:text-[#44372D] font-semibold"
            >
              Analytics <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {topSellers.length === 0 ? (
            <p className="text-xs text-[#8B8175] py-4">
              Best-sellers will appear once customer orders are placed.
            </p>
          ) : (
            <div className="divide-y divide-[#E6DED1]/60 text-xs">
              {topSellers.map((item) => (
                <div key={item.name} className="py-3 flex items-center justify-between gap-3">
                  <span className="font-medium text-[#44372D] truncate">{item.name}</span>
                  <div className="text-right shrink-0">
                    <span className="font-semibold text-[#44372D]">
                      {item.units} {item.units === 1 ? 'pair' : 'pairs'}
                    </span>
                    <span className="text-[#8B8175] ml-2">({formatINR(item.revenue)})</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminCard>

        {/* Recent Inventory Movements */}
        <AdminCard className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E6DED1] pb-3">
            <h2 className="font-serif text-2xl text-[#44372D]">Recent Stock Movements</h2>
            <Link
              href="/admin/inventory"
              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.14em] text-[#C3A36B] hover:text-[#44372D] font-semibold"
            >
              Full Ledger <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {movements.length === 0 ? (
            <p className="text-xs text-[#8B8175] py-4">
              No stock movements recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E6DED1]/60 text-xs">
              {movements.slice(0, 6).map((m) => (
                <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-[#44372D] truncate">
                      {m.productName} ({m.size})
                    </p>
                    <p className="text-[#8B8175] truncate">
                      {m.movementType} · {m.reason || 'Recorded adjustment'}
                    </p>
                  </div>
                  <span className="font-semibold text-[#44372D] shrink-0">
                    {m.previousQuantity} → {m.newQuantity}
                  </span>
                </div>
              ))}
            </div>
          )}
        </AdminCard>
      </div>
    </div>
  );
};
