'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Boxes, RefreshCw, Search } from 'lucide-react';
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminFeedbackBanner,
  AdminKpiCard,
  AdminModal,
  AdminPageHeader,
} from '@/components/admin/ui/AdminPrimitives';
import type { InventoryMovement } from '@/types/ecommerce';

export interface AdminVariantRow {
  id: string;
  productId: string;
  productName: string;
  productImage?: string;
  category: string;
  color: string;
  size: string;
  sku: string;
  stock: number;
  reservedQuantity: number;
  availableStock: number;
  lowStockThreshold: number;
  isActive: boolean;
}

export const InventoryClient: React.FC = () => {
  const [variants, setVariants] = useState<AdminVariantRow[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'shoes' | 'slippers'>('all');
  const [sizeFilter, setSizeFilter] = useState('all');
  const [colourFilter, setColourFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  const [inputs, setInputs] = useState<Record<string, { qty: string; reason: string }>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmSet, setConfirmSet] = useState<{
    variant: AdminVariantRow;
    newQty: number;
    reason: string;
  } | null>(null);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/inventory', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ text: data.error || 'Unable to load inventory.', isError: true });
        return;
      }
      setVariants(Array.isArray(data.variants) ? data.variants : []);
      setMovements(Array.isArray(data.movements) ? data.movements : []);
    } catch {
      setFeedback({ text: 'Network error loading inventory.', isError: true });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const executeAdjustment = async (
    v: AdminVariantRow,
    action: 'add' | 'reduce' | 'set' | 'threshold',
    qtyNum: number,
    reason: string
  ) => {
    const key = `${v.productId}-${v.color}-${v.size}`;
    if (busyKey === key) return;
    setBusyKey(key);
    try {
      const res = await fetch('/api/admin/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: v.productId,
          size: v.size,
          action,
          quantity: action === 'threshold' ? undefined : qtyNum,
          lowStockThreshold: action === 'threshold' ? qtyNum : undefined,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ text: data.error || 'Stock adjustment failed.', isError: true });
        return;
      }
      setFeedback({
        text:
          action === 'threshold'
            ? `Updated low-stock threshold for ${v.productName} (${v.size}) to ${data.lowStockThreshold}.`
            : `Updated ${v.productName} (${v.color} · ${v.size}) stock to ${data.newStock}.`,
      });
      await loadInventory();
    } catch {
      setFeedback({ text: 'Network error while updating stock.', isError: true });
    } finally {
      setBusyKey(null);
    }
  };

  const handleAction = async (
    v: AdminVariantRow,
    action: 'add' | 'reduce' | 'set' | 'threshold'
  ) => {
    const key = `${v.productId}-${v.color}-${v.size}`;
    const entry = inputs[key] ?? { qty: '5', reason: '' };
    const qtyNum = Number(entry.qty);

    if (!Number.isFinite(qtyNum) || qtyNum < 0) {
      setFeedback({ text: 'Quantity must be zero or greater.', isError: true });
      return;
    }
    if ((action === 'add' || action === 'reduce') && qtyNum <= 0) {
      setFeedback({ text: 'Quantity must be greater than zero.', isError: true });
      return;
    }
    if (action === 'reduce') {
      if (!entry.reason || entry.reason.trim().length < 2) {
        setFeedback({ text: 'A reason is required when reducing stock.', isError: true });
        return;
      }
      if (v.stock - qtyNum < 0) {
        setFeedback({ text: 'Stock cannot be negative.', isError: true });
        return;
      }
      if (v.stock - qtyNum < v.reservedQuantity) {
        setFeedback({
          text: `Cannot reduce stock below reserved quantity (${v.reservedQuantity}).`,
          isError: true,
        });
        return;
      }
    }
    if (action === 'set') {
      if (qtyNum < v.reservedQuantity) {
        setFeedback({
          text: `Stock cannot be set below reserved quantity (${v.reservedQuantity}).`,
          isError: true,
        });
        return;
      }
      setConfirmSet({
        variant: v,
        newQty: qtyNum,
        reason: entry.reason?.trim() || 'Exact stock reconciliation',
      });
      return;
    }

    const reason =
      entry.reason?.trim() ||
      (action === 'add' ? 'Stock replenishment' : 'Threshold adjustment');
    await executeAdjustment(v, action, qtyNum, reason);
  };

  const uniqueSizes = Array.from(new Set(variants.map((v) => v.size)));
  const uniqueColours = Array.from(new Set(variants.map((v) => v.color).filter(Boolean)));

  const filtered = variants.filter((v) => {
    if (categoryFilter !== 'all' && v.category !== categoryFilter) return false;
    if (sizeFilter !== 'all' && v.size !== sizeFilter) return false;
    if (colourFilter !== 'all' && v.color !== colourFilter) return false;
    if (stockFilter === 'low' && (v.availableStock === 0 || v.availableStock > v.lowStockThreshold))
      return false;
    if (stockFilter === 'out' && v.availableStock !== 0) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!v.productName.toLowerCase().includes(q) && !v.sku.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const totalUnits = variants.reduce((s, v) => s + v.availableStock, 0);
  const lowCount = variants.filter(
    (v) => v.availableStock > 0 && v.availableStock <= v.lowStockThreshold
  ).length;
  const outCount = variants.filter((v) => v.availableStock === 0).length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Variant Ledger"
        title="Inventory Management"
        description="Control stock per product, colour, size, and SKU with mandatory audit movements."
        actions={
          <AdminButton onClick={loadInventory} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </AdminButton>
        }
      />

      <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminKpiCard label="Total Variants" value={variants.length} />
        <AdminKpiCard label="Available Units" value={totalUnits} />
        <AdminKpiCard
          label="Low Stock Variants"
          value={lowCount}
          tone={lowCount > 0 ? 'gold' : 'default'}
        />
        <AdminKpiCard
          label="Out-of-Stock Variants"
          value={outCount}
          tone={outCount > 0 ? 'danger' : 'default'}
        />
      </div>

      {/* Filters */}
      <AdminCard className="p-4 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px] flex items-center gap-2 px-3 py-2 border border-[#E6DED1] rounded-[5px]">
          <Search className="w-3.5 h-3.5 text-[#8B8175]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by SKU or product name..."
            className="w-full text-xs focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
          className="px-3 py-2 border border-[#E6DED1] rounded-[5px] text-xs bg-[#FFFFFF]"
        >
          <option value="all">All Categories</option>
          <option value="shoes">Shoes</option>
          <option value="slippers">Slippers</option>
        </select>
        <select
          value={colourFilter}
          onChange={(e) => setColourFilter(e.target.value)}
          className="px-3 py-2 border border-[#E6DED1] rounded-[5px] text-xs bg-[#FFFFFF]"
        >
          <option value="all">All Colours</option>
          {uniqueColours.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={sizeFilter}
          onChange={(e) => setSizeFilter(e.target.value)}
          className="px-3 py-2 border border-[#E6DED1] rounded-[5px] text-xs bg-[#FFFFFF]"
        >
          <option value="all">All Sizes</option>
          {uniqueSizes.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
          className="px-3 py-2 border border-[#E6DED1] rounded-[5px] text-xs bg-[#FFFFFF]"
        >
          <option value="all">All Stock Levels</option>
          <option value="low">Low Stock Only</option>
          <option value="out">Out of Stock Only</option>
        </select>
      </AdminCard>

      {loading ? (
        <AdminCard className="p-8 text-center text-xs text-[#8B8175]">
          Loading variant inventory...
        </AdminCard>
      ) : filtered.length === 0 ? (
        <AdminEmptyState
          icon={<Boxes className="w-5 h-5" />}
          title="No Matching Variants"
          description="No inventory variants match the active search or filter criteria."
        />
      ) : (
        <>
          {/* Mobile Variant Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((v) => {
              const key = `${v.productId}-${v.color}-${v.size}`;
              const entry = inputs[key] ?? { qty: '5', reason: '' };
              const busy = busyKey === key;
              return (
                <AdminCard key={key} className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={v.productImage || '/images/products/shoe-loafer-espresso.jpg'}
                      alt={v.productName}
                      className="w-12 h-14 object-cover rounded-[4px] border border-[#E6DED1] shrink-0"
                    />
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="font-semibold text-[#44372D] truncate">{v.productName}</p>
                      <p className="text-[#8B8175]">
                        {v.sku} · {v.color} · {v.size}
                      </p>
                      <p className="mt-1 font-medium text-[#44372D]">
                        Stock: {v.stock} · Reserved: {v.reservedQuantity} · Avail:{' '}
                        {v.availableStock} (≤{v.lowStockThreshold})
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      value={entry.qty}
                      onChange={(e) =>
                        setInputs((p) => ({ ...p, [key]: { ...entry, qty: e.target.value } }))
                      }
                      className="px-2.5 py-2 border border-[#E6DED1] rounded-[5px] text-xs"
                      placeholder="Quantity"
                    />
                    <input
                      type="text"
                      value={entry.reason}
                      onChange={(e) =>
                        setInputs((p) => ({ ...p, [key]: { ...entry, reason: e.target.value } }))
                      }
                      className="px-2.5 py-2 border border-[#E6DED1] rounded-[5px] text-xs"
                      placeholder="Reason (req. for reduce)"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <AdminButton
                      size="sm"
                      variant="primary"
                      disabled={busy}
                      onClick={() => handleAction(v, 'add')}
                    >
                      Add Stock
                    </AdminButton>
                    <AdminButton
                      size="sm"
                      variant="danger"
                      disabled={busy}
                      onClick={() => handleAction(v, 'reduce')}
                    >
                      Reduce Stock
                    </AdminButton>
                    <AdminButton
                      size="sm"
                      variant="gold"
                      disabled={busy}
                      onClick={() => handleAction(v, 'set')}
                    >
                      Set Stock
                    </AdminButton>
                    <AdminButton
                      size="sm"
                      disabled={busy}
                      onClick={() => handleAction(v, 'threshold')}
                    >
                      Set Threshold
                    </AdminButton>
                  </div>
                </AdminCard>
              );
            })}
          </div>

          {/* Desktop Variants Table */}
          <AdminCard className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F5F1E9]/60 border-b border-[#E6DED1] text-[10px] uppercase tracking-[0.14em] text-[#8B8175]">
                  <tr>
                    <th className="p-3.5">Product &amp; SKU</th>
                    <th className="p-3.5">Colour &amp; Size</th>
                    <th className="p-3.5">Stock / Reserved / Avail</th>
                    <th className="p-3.5">Threshold</th>
                    <th className="p-3.5">Adjustment Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DED1]/70">
                  {filtered.map((v) => {
                    const key = `${v.productId}-${v.color}-${v.size}`;
                    const entry = inputs[key] ?? { qty: '5', reason: '' };
                    const busy = busyKey === key;
                    const isLow = v.availableStock <= v.lowStockThreshold;
                    return (
                      <tr key={key} className="hover:bg-[#F5F1E9]/35">
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                v.productImage || '/images/products/shoe-loafer-espresso.jpg'
                              }
                              alt={v.productName}
                              className="w-10 h-11 object-cover rounded-[4px] border border-[#E6DED1] shrink-0"
                            />
                            <div>
                              <p className="font-semibold text-[#44372D]">{v.productName}</p>
                              <p className="font-mono text-[11px] text-[#8B8175]">{v.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <p className="font-medium text-[#44372D]">{v.size}</p>
                          <p className="text-[11px] text-[#8B8175]">{v.color}</p>
                        </td>
                        <td className="p-3.5 space-y-0.5">
                          <p className="text-[#8B8175]">
                            Current: <strong className="text-[#44372D]">{v.stock}</strong> ·
                            Reserved:{' '}
                            <strong className="text-[#44372D]">{v.reservedQuantity}</strong>
                          </p>
                          <p
                            className={`inline-flex items-center gap-1 font-semibold ${
                              v.availableStock === 0
                                ? 'text-[#9E3B33]'
                                : isLow
                                ? 'text-[#8C6D3F]'
                                : 'text-[#44372D]'
                            }`}
                          >
                            {isLow && <AlertTriangle className="w-3.5 h-3.5" />}
                            Available: {v.availableStock}
                          </p>
                        </td>
                        <td className="p-3.5 text-[#8B8175]">≤ {v.lowStockThreshold}</td>
                        <td className="p-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              aria-label={`Quantity for ${v.productName} ${v.size}`}
                              value={entry.qty}
                              onChange={(e) =>
                                setInputs((p) => ({
                                  ...p,
                                  [key]: { ...entry, qty: e.target.value },
                                }))
                              }
                              className="w-16 px-2 py-1.5 border border-[#E6DED1] rounded-[4px]"
                            />
                            <input
                              type="text"
                              aria-label={`Reason for ${v.productName} ${v.size}`}
                              value={entry.reason}
                              onChange={(e) =>
                                setInputs((p) => ({
                                  ...p,
                                  [key]: { ...entry, reason: e.target.value },
                                }))
                              }
                              placeholder="Reason (req. for reduce)"
                              className="w-40 px-2 py-1.5 border border-[#E6DED1] rounded-[4px]"
                            />
                            <AdminButton
                              size="sm"
                              variant="primary"
                              disabled={busy}
                              onClick={() => handleAction(v, 'add')}
                            >
                              Add Stock
                            </AdminButton>
                            <AdminButton
                              size="sm"
                              variant="danger"
                              disabled={busy}
                              onClick={() => handleAction(v, 'reduce')}
                            >
                              Reduce Stock
                            </AdminButton>
                            <AdminButton
                              size="sm"
                              variant="gold"
                              disabled={busy}
                              onClick={() => handleAction(v, 'set')}
                            >
                              Set Stock
                            </AdminButton>
                            <AdminButton
                              size="sm"
                              disabled={busy}
                              onClick={() => handleAction(v, 'threshold')}
                            >
                              Threshold
                            </AdminButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </AdminCard>
        </>
      )}

      {/* Movement History Ledger */}
      <AdminCard className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6DED1]">
          <h2 className="font-serif text-2xl text-[#44372D]">Inventory Movement History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F5F1E9]/60 border-b border-[#E6DED1] text-[10px] uppercase tracking-[0.14em] text-[#8B8175]">
              <tr>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Product &amp; Size</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Previous → New</th>
                <th className="p-3.5">Reason</th>
                <th className="p-3.5">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DED1]/60">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-[#8B8175]">
                    No inventory movements recorded yet.
                  </td>
                </tr>
              ) : (
                movements.map((m) => (
                  <tr key={m.id}>
                    <td className="p-3.5 text-[#8B8175] whitespace-nowrap">
                      {new Date(m.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="p-3.5 font-medium text-[#44372D]">
                      {m.productName} ({m.size})
                    </td>
                    <td className="p-3.5">
                      <AdminBadge>{m.movementType}</AdminBadge>
                    </td>
                    <td className="p-3.5 font-semibold text-[#44372D] whitespace-nowrap">
                      {m.previousQuantity} → {m.newQuantity} (
                      {m.quantity > 0 ? `+${m.quantity}` : m.quantity})
                    </td>
                    <td className="p-3.5 text-[#8B8175]">{m.reason || '—'}</td>
                    <td className="p-3.5 text-[#8B8175]">{m.createdByEmail || 'System'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {/* Confirm Set Stock Modal */}
      <AdminModal
        open={Boolean(confirmSet)}
        onClose={() => setConfirmSet(null)}
        eyebrow="Confirm Stock Override"
        title="Set Exact Stock"
        maxWidth="max-w-md"
      >
        {confirmSet && (
          <div className="space-y-4 text-xs">
            <p className="text-[#8B8175] leading-relaxed">
              Update{' '}
              <strong className="text-[#44372D]">
                {confirmSet.variant.productName} ({confirmSet.variant.color} ·{' '}
                {confirmSet.variant.size})
              </strong>{' '}
              from <strong className="text-[#44372D]">{confirmSet.variant.stock}</strong> to{' '}
              <strong className="text-[#44372D]">{confirmSet.newQty}</strong> units?
            </p>
            <div className="flex justify-end gap-2">
              <AdminButton onClick={() => setConfirmSet(null)}>Cancel</AdminButton>
              <AdminButton
                variant="primary"
                onClick={async () => {
                  const target = confirmSet;
                  setConfirmSet(null);
                  await executeAdjustment(
                    target.variant,
                    'set',
                    target.newQty,
                    target.reason
                  );
                }}
              >
                Confirm Set Stock
              </AdminButton>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
};
