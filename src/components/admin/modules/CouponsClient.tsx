'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, TicketPercent } from 'lucide-react';
import { formatINR } from '@/lib/utils/format';
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminFeedbackBanner,
  AdminModal,
  AdminPageHeader,
} from '@/components/admin/ui/AdminPrimitives';

interface CouponRow {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
}

export const CouponsClient: React.FC = () => {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    code: '',
    discountType: 'percentage' as 'percentage' | 'fixed',
    discountValue: '10',
    minOrderAmount: '2000',
    maxUses: '',
    expiresAt: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/coupons', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) setCoupons(data.coupons ?? []);
      else setFeedback({ text: data.error || 'Failed to load coupons.', isError: true });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: form.code,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount) || 0,
        maxUses: form.maxUses ? Number(form.maxUses) : null,
        expiresAt: form.expiresAt || null,
        isActive: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ text: data.error || 'Unable to create coupon.', isError: true });
      return;
    }
    setModalOpen(false);
    setForm({
      code: '',
      discountType: 'percentage',
      discountValue: '10',
      minOrderAmount: '2000',
      maxUses: '',
      expiresAt: '',
    });
    setFeedback({ text: 'Coupon created.' });
    await load();
  };

  const toggleActive = async (c: CouponRow) => {
    const res = await fetch('/api/admin/coupons', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
    });
    if (res.ok) {
      setCoupons((prev) =>
        prev.map((row) => (row.id === c.id ? { ...row, isActive: !row.isActive } : row))
      );
      setFeedback({ text: `Coupon ${c.code} ${!c.isActive ? 'activated' : 'paused'}.` });
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Promotions"
        title="Coupons & Discounts"
        description="Manage promotional codes, minimum order thresholds, expiry dates, and redemption limits."
        actions={
          <AdminButton variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> Create Coupon
          </AdminButton>
        }
      />
      <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {loading ? (
        <AdminCard className="p-8 text-center text-xs text-[#8B8175]">
          Loading coupons...
        </AdminCard>
      ) : coupons.length === 0 ? (
        <AdminEmptyState
          icon={<TicketPercent className="w-5 h-5" />}
          title="No Coupons Configured"
          description="Create your first seasonal discount code for COD checkout."
        />
      ) : (
        <AdminCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F5F1E9]/60 border-b border-[#E6DED1] text-[10px] uppercase tracking-[0.14em] text-[#8B8175]">
                <tr>
                  <th className="p-3.5">Code</th>
                  <th className="p-3.5">Discount</th>
                  <th className="p-3.5">Min. Order</th>
                  <th className="p-3.5">Usage</th>
                  <th className="p-3.5">Expiry</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DED1]/70">
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3.5 font-mono font-semibold text-[#44372D]">{c.code}</td>
                    <td className="p-3.5">
                      {c.discountType === 'percentage'
                        ? `${c.discountValue}%`
                        : formatINR(c.discountValue)}
                    </td>
                    <td className="p-3.5">{formatINR(c.minOrderAmount)}</td>
                    <td className="p-3.5">
                      {c.usedCount} / {c.maxUses ?? '∞'}
                    </td>
                    <td className="p-3.5 text-[#8B8175]">
                      {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString('en-IN') : 'No expiry'}
                    </td>
                    <td className="p-3.5">
                      <AdminBadge variant={c.isActive ? 'gold' : 'default'}>
                        {c.isActive ? 'Active' : 'Paused'}
                      </AdminBadge>
                    </td>
                    <td className="p-3.5 text-right">
                      <AdminButton size="sm" onClick={() => toggleActive(c)}>
                        {c.isActive ? 'Pause' : 'Activate'}
                      </AdminButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminCard>
      )}

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        eyebrow="New Discount"
        title="Create Coupon"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
              Coupon Code *
            </label>
            <input
              type="text"
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="ELEGANCE15"
              className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px] font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                Discount Type
              </label>
              <select
                value={form.discountType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    discountType: e.target.value as 'percentage' | 'fixed',
                  })
                }
                className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px] bg-[#FFFFFF]"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (INR)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                Value *
              </label>
              <input
                type="number"
                required
                min={1}
                value={form.discountValue}
                onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                Min Order (INR)
              </label>
              <input
                type="number"
                min={0}
                value={form.minOrderAmount}
                onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                Usage Limit
              </label>
              <input
                type="number"
                min={1}
                value={form.maxUses}
                onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
                placeholder="Unlimited"
                className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <AdminButton type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </AdminButton>
            <AdminButton type="submit" variant="primary">
              Create Coupon
            </AdminButton>
          </div>
        </form>
      </AdminModal>
    </div>
  );
};
