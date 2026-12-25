import { z } from 'zod';
import { requireAdmin, recordAuditLog } from '@/lib/auth/adminGuard';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

const rolePatchSchema = z.object({
  userId: z.string().trim().min(1),
  role: z.enum(['admin', 'customer']),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const [{ data: users, error: usersErr }, { data: auditLogs }] = await Promise.all([
    auth.admin
      .from('profiles')
      .select('id, email, full_name, role, created_at')
      .order('created_at', { ascending: false })
      .limit(100),
    auth.admin
      .from('admin_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  if (usersErr) {
    logServerError('GET /api/admin/permissions', usersErr);
    return apiError('Unable to load admin users.', 500);
  }

  return apiSuccess({
    users: users ?? [],
    auditLogs: auditLogs ?? [],
    currentUserId: auth.user.id,
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const body = await request.json().catch(() => null);
  const parsed = rolePatchSchema.safeParse(body);
  if (!parsed.success) {
    return apiError('Invalid role update payload.', 400);
  }

  if (parsed.data.userId === auth.user.id && parsed.data.role !== 'admin') {
    return apiError('You cannot remove your own administrator role.', 400);
  }

  const { data, error } = await auth.admin
    .from('profiles')
    .update({
      role: parsed.data.role,
      updated_at: new Date().toISOString(),
    })
    .eq('id', parsed.data.userId)
    .select('id, email, full_name, role, created_at')
    .single();

  if (error) {
    logServerError('PATCH /api/admin/permissions', error);
    return apiError('Unable to update user role.', 500);
  }

  await recordAuditLog({
    admin: auth.admin,
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: 'user.role_update',
    entityType: 'profile',
    entityId: parsed.data.userId,
    details: { newRole: parsed.data.role, targetEmail: data?.email },
  });

  return apiSuccess({ user: data });
}
