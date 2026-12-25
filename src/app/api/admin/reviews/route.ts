import { z } from 'zod';
import { requireAdmin, recordAuditLog } from '@/lib/auth/adminGuard';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

const reviewPatchSchema = z.object({
  id: z.string().trim().min(1),
  status: z.enum(['pending', 'approved', 'hidden', 'archived']),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const { data, error } = await auth.admin
    .from('product_reviews')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    if (error.code === '42P01' || error.code === 'PGRST205') {
      return apiSuccess({ reviews: [], tableMissing: true });
    }
    logServerError('GET /api/admin/reviews', error);
    return apiError('Unable to load reviews.', 500);
  }

  return apiSuccess({ reviews: data ?? [], tableMissing: false });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const body = await request.json().catch(() => null);
  const parsed = reviewPatchSchema.safeParse(body);
  if (!parsed.success) {
    return apiError('Invalid review update payload.', 400);
  }

  const { data, error } = await auth.admin
    .from('product_reviews')
    .update({
      status: parsed.data.status,
      moderated_by: auth.user.id,
      moderated_at: new Date().toISOString(),
    })
    .eq('id', parsed.data.id)
    .select()
    .single();

  if (error) {
    logServerError('PATCH /api/admin/reviews', error);
    return apiError('Unable to update review.', 500);
  }

  await recordAuditLog({
    admin: auth.admin,
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: 'review.moderate',
    entityType: 'review',
    entityId: parsed.data.id,
    details: { status: parsed.data.status },
  });

  return apiSuccess({ review: data });
}
