'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AdminButton,
  AdminCard,
  AdminFeedbackBanner,
  AdminPageHeader,
} from '@/components/admin/ui/AdminPrimitives';

export const SettingsClient: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tableMissing, setTableMissing] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [form, setForm] = useState({
    storeName: 'LUMISOLE',
    supportEmail: 'concierge@lumisole.in',
    freeShippingThreshold: 999,
    standardShippingFee: 149,
    gstRatePercent: 12,
    returnWindowDays: 7,
    codEnabled: true,
    onlinePaymentsEnabled: false,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/settings?scope=store_public', {
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && data.settings) {
        setForm(data.settings);
        setTableMissing(Boolean(data.tableMissing));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: 'store_public', settings: form }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ text: data.error || 'Unable to save settings.', isError: true });
        return;
      }
      setFeedback({ text: 'Store settings saved.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Platform Configuration"
        title="Store Settings"
        description="Configure shipping thresholds, tax rate, return policy window, and active COD checkout behavior."
      />
      <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {tableMissing && (
        <AdminCard className="p-4 border-[#C3A36B] text-xs text-[#44372D]">
          Run <code>supabase/migrations/006_admin_overhaul.sql</code> in Supabase SQL Editor to
          persist changes in <code>store_settings</code>.
        </AdminCard>
      )}

      {loading ? (
        <AdminCard className="p-8 text-center text-xs text-[#8B8175]">
          Loading store settings...
        </AdminCard>
      ) : (
        <AdminCard className="p-6">
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Brand Name
                </label>
                <input
                  type="text"
                  value={form.storeName}
                  onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Customer Support Email
                </label>
                <input
                  type="email"
                  value={form.supportEmail}
                  onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Free Shipping Threshold (INR)
                </label>
                <input
                  type="number"
                  value={form.freeShippingThreshold}
                  onChange={(e) =>
                    setForm({ ...form, freeShippingThreshold: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Standard Shipping Fee (INR)
                </label>
                <input
                  type="number"
                  value={form.standardShippingFee}
                  onChange={(e) =>
                    setForm({ ...form, standardShippingFee: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  GST Rate (%)
                </label>
                <input
                  type="number"
                  value={form.gstRatePercent}
                  onChange={(e) =>
                    setForm({ ...form, gstRatePercent: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Return Window (Days)
                </label>
                <input
                  type="number"
                  value={form.returnWindowDays}
                  onChange={(e) =>
                    setForm({ ...form, returnWindowDays: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
            </div>

            <div className="p-4 bg-[#F5F1E9]/60 border border-[#E6DED1] rounded-[5px] space-y-1">
              <p className="font-semibold text-[#44372D]">Payment Mode: COD Only</p>
              <p className="text-[#8B8175]">
                Online gateways remain disabled by server policy (<code>ENABLE_ONLINE_PAYMENTS</code>).
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <AdminButton type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Settings'}
              </AdminButton>
            </div>
          </form>
        </AdminCard>
      )}
    </div>
  );
};
