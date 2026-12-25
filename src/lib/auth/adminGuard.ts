import type { SupabaseClient } from '@supabase/supabase-js';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { logServerError } from '@/lib/utils/api';

export async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  const admin = createAdminSupabaseClient();

  if (!supabase || !admin) {
    return {
      ok: false as const,
      status: 503 as const,
      error: 'Supabase authentication is not configured on this server.',
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false as const,
      status: 401 as const,
      error: 'Authentication required.',
    };
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return {
      ok: false as const,
      status: 403 as const,
      error: 'Administrator privileges required.',
    };
  }

  return { ok: true as const, admin, user };
}

export async function recordAuditLog(params: {
  admin: SupabaseClient;
  actorId: string;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}): Promise<void> {
  try {
    const { error } = await params.admin.from('admin_audit_logs').insert({
      actor_id: params.actorId,
      actor_email: params.actorEmail ?? null,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      details: params.details ?? {},
    });

    if (error && error.code !== '42P01' && error.code !== 'PGRST205') {
      logServerError('recordAuditLog', error);
    }
  } catch (err) {
    logServerError('recordAuditLog', err);
  }
}
