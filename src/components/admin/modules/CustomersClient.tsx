'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Search, Users } from 'lucide-react';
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

interface CustomerRow {
  id: string;
  email: string;
  fullName: string;
  mobile: string;
  role: string;
  createdAt: string;
  totalOrders: number;
  totalSpent: number;
  orders: Array<{
    id: string;
    orderNumber: string;
    totalAmount: number;
    orderStatus: string;
    createdAt: string;
  }>;
}

export const CustomersClient: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [selected, setSelected] = useState<CustomerRow | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/customers?limit=100', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ text: data.error || 'Unable to load customers.', isError: true });
        return;
      }
      setCustomers(Array.isArray(data.customers) ? data.customers : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const filtered = customers.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.mobile.includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Clientele Directory"
        title="Customers"
        description="View customer profiles, registration dates, order counts, and lifetime COD spending."
      />

      <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <AdminCard className="p-4">
        <div className="flex items-center gap-2 px-3 py-2 border border-[#E6DED1] rounded-[5px]">
          <Search className="w-3.5 h-3.5 text-[#8B8175]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, email, or mobile..."
            className="w-full text-xs focus:outline-none"
          />
        </div>
      </AdminCard>

      {loading ? (
        <AdminCard className="p-8 text-center text-xs text-[#8B8175]">
          Loading customer directory...
        </AdminCard>
      ) : filtered.length === 0 ? (
        <AdminEmptyState
          icon={<Users className="w-5 h-5" />}
          title="No Customers Found"
          description="No customer profiles match your search."
        />
      ) : (
        <AdminCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F5F1E9]/60 border-b border-[#E6DED1] text-[10px] uppercase tracking-[0.14em] text-[#8B8175]">
                <tr>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Mobile</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Registered</th>
                  <th className="p-3.5">Total Orders</th>
                  <th className="p-3.5">Total Spend</th>
                  <th className="p-3.5 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DED1]/70">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F5F1E9]/35">
                    <td className="p-3.5">
                      <p className="font-semibold text-[#44372D]">{c.fullName}</p>
                      <p className="text-[11px] text-[#8B8175]">{c.email}</p>
                    </td>
                    <td className="p-3.5 text-[#44372D]">{c.mobile}</td>
                    <td className="p-3.5">
                      <AdminBadge variant={c.role === 'admin' ? 'dark' : 'default'}>
                        {c.role}
                      </AdminBadge>
                    </td>
                    <td className="p-3.5 text-[#8B8175]">
                      {new Date(c.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="p-3.5 font-semibold text-[#44372D]">{c.totalOrders}</td>
                    <td className="p-3.5 font-semibold text-[#44372D]">
                      {formatINR(c.totalSpent)}
                    </td>
                    <td className="p-3.5 text-right">
                      <AdminButton size="sm" onClick={() => setSelected(c)}>
                        <Eye className="w-3 h-3" /> History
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
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        eyebrow="Customer Profile"
        title={selected?.fullName ?? ''}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-4 bg-[#F5F1E9]/60 border border-[#E6DED1] rounded-[5px]">
              <div>
                <p className="text-[10px] uppercase text-[#8B8175]">Email</p>
                <p className="font-medium text-[#44372D]">{selected.email}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-[#8B8175]">Lifetime Spend</p>
                <p className="font-semibold text-[#44372D]">{formatINR(selected.totalSpent)}</p>
              </div>
            </div>
            <h3 className="font-serif text-xl text-[#44372D]">Order History</h3>
            {selected.orders.length === 0 ? (
              <p className="text-[#8B8175]">No orders recorded for this customer.</p>
            ) : (
              <div className="divide-y divide-[#E6DED1] border border-[#E6DED1] rounded-[5px]">
                {selected.orders.map((o) => (
                  <div key={o.id} className="p-3 flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-[#44372D]">{o.orderNumber}</p>
                      <p className="text-[#8B8175]">
                        {new Date(o.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <AdminBadge>{o.orderStatus}</AdminBadge>
                      <span className="font-semibold">{formatINR(o.totalAmount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </AdminModal>
    </div>
  );
};
