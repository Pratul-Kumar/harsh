'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminFeedbackBanner,
  AdminPageHeader,
} from '@/components/admin/ui/AdminPrimitives';

interface UserRow {
  id: string;
  email: string;
  full_name: string | null;
  role: 'admin' | 'customer';
  created_at: string;
}

interface AuditLogRow {
  id: string;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
}

export const PermissionsClient: React.FC = () => {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [currentUserId, setCurrentUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/permissions', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users ?? []);
        setAuditLogs(data.auditLogs ?? []);
        setCurrentUserId(data.currentUserId ?? '');
      } else {
        setFeedback({ text: data.error || 'Failed to load permissions.', isError: true });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRole = async (u: UserRow) => {
    const nextRole = u.role === 'admin' ? 'customer' : 'admin';
    const res = await fetch('/api/admin/permissions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: u.id, role: nextRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ text: data.error || 'Unable to update role.', isError: true });
      return;
    }
    setFeedback({ text: `Updated ${u.email} to ${nextRole}.` });
    await load();
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Access Control & Security"
        title="Admin Users & Permissions"
        description="Manage server-enforced administrator roles and inspect recent admin audit logs."
      />
      <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <AdminCard className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6DED1]">
          <h2 className="font-serif text-2xl text-[#44372D]">User Role Directory</h2>
        </div>
        {loading ? (
          <div className="p-8 text-center text-xs text-[#8B8175]">Loading users...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F5F1E9]/60 border-b border-[#E6DED1] text-[10px] uppercase tracking-[0.14em] text-[#8B8175]">
                <tr>
                  <th className="p-3.5">User</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Joined</th>
                  <th className="p-3.5 text-right">Permission Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DED1]/70">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-3.5">
                      <p className="font-semibold text-[#44372D]">
                        {u.full_name || 'User'}
                      </p>
                      <p className="text-[11px] text-[#8B8175]">{u.email}</p>
                    </td>
                    <td className="p-3.5">
                      <AdminBadge variant={u.role === 'admin' ? 'dark' : 'default'}>
                        {u.role}
                      </AdminBadge>
                    </td>
                    <td className="p-3.5 text-[#8B8175]">
                      {new Date(u.created_at).toLocaleDateString('en-IN')}
                    </td>
                    <td className="p-3.5 text-right">
                      {u.id === currentUserId ? (
                        <span className="text-[11px] text-[#8B8175]">Current Session</span>
                      ) : (
                        <AdminButton
                          size="sm"
                          variant={u.role === 'admin' ? 'danger' : 'primary'}
                          onClick={() => toggleRole(u)}
                        >
                          {u.role === 'admin' ? 'Revoke Admin' : 'Grant Admin'}
                        </AdminButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      <AdminCard className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6DED1]">
          <h2 className="font-serif text-2xl text-[#44372D]">Recent Admin Audit Logs</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F5F1E9]/60 border-b border-[#E6DED1] text-[10px] uppercase tracking-[0.14em] text-[#8B8175]">
              <tr>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Actor</th>
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DED1]/60">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-[#8B8175]">
                    No audit log entries yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="p-3.5 text-[#8B8175]">
                      {new Date(log.created_at).toLocaleString('en-IN')}
                    </td>
                    <td className="p-3.5">{log.actor_email || 'System'}</td>
                    <td className="p-3.5 font-mono text-[#44372D]">{log.action}</td>
                    <td className="p-3.5 text-[#8B8175]">
                      {log.entity_type} {log.entity_id ? `(${log.entity_id.slice(0, 8)}…)` : ''}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </div>
  );
};
