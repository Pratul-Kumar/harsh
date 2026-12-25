import React from 'react';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getLiveProducts } from '@/lib/products/catalogue';
import { mapSupabaseOrder } from '@/lib/utils/orderMapper';
import { OverviewClient } from '@/components/admin/modules/OverviewClient';
import type { InventoryMovement } from '@/types/ecommerce';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const admin = createAdminSupabaseClient();
  const [liveProducts, ordersRes, customersRes, movementsRes] = await Promise.all([
    getLiveProducts(),
    admin
      ? admin
          .from('orders')
          .select('*, order_items(*)')
          .order('created_at', { ascending: false })
          .limit(200)
      : Promise.resolve({ data: [] }),
    admin
      ? admin.from('profiles').select('id', { count: 'exact', head: true })
      : Promise.resolve({ count: 0 }),
    admin
      ? admin
          .from('inventory_movements')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(20)
      : Promise.resolve({ data: [] }),
  ]);

  const movements: InventoryMovement[] = (movementsRes.data ?? []).map((m) => ({
    id: String(m.id),
    variantId: m.variant_id ? String(m.variant_id) : undefined,
    productId: m.product_id ? String(m.product_id) : undefined,
    productName: String(m.product_name ?? ''),
    size: String(m.size ?? ''),
    movementType: m.movement_type,
    quantity: Number(m.quantity ?? 0),
    previousQuantity: Number(m.previous_quantity ?? 0),
    newQuantity: Number(m.new_quantity ?? 0),
    referenceType: m.reference_type ?? undefined,
    referenceId: m.reference_id ?? undefined,
    reason: m.reason ?? undefined,
    createdByEmail: m.created_by_email ?? undefined,
    createdAt: String(m.created_at ?? new Date().toISOString()),
  }));

  return (
    <OverviewClient
      products={liveProducts}
      orders={(ordersRes.data ?? []).map(mapSupabaseOrder)}
      totalCustomers={customersRes.count ?? 0}
      movements={movements}
    />
  );
}
