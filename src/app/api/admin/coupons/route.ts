import { z } from 'zod';
import { requireAdmin, recordAuditLog } from '@/lib/auth/adminGuard';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

const couponSchema = z.object({
  code: z.string().trim().min(3).max(32).transform((v) => v.toUpperCase()),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.coerce.number().int().min(1).max(100000),
  minOrderAmount: z.coerce.number().int().min(0).max(500000).default(0),
  maxUses: z.coerce.number().int().min(1).max(1000000).nullable().optional(),
  expiresAt: z.string().trim().nullable().optional(),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const { data, error } = await auth.admin
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    logServerError('GET /api/admin/coupons', error);
    return apiError('Unable to load coupons.', 500);
  }

  return apiSuccess({
    coupons: (data ?? []).map((c) => ({
      id: String(c.id),
      code: String(c.code),
      discountType: c.discount_type as 'percentage' | 'fixed',
      discountValue: Number(c.discount_value ?? 0),
      minOrderAmount: Number(c.min_order_amount ?? 0),
      maxUses: c.max_uses ?? null,
      usedCount: Number(c.used_count ?? 0),
      isActive: Boolean(c.is_active),
      expiresAt: c.expires_at ?? null,
      createdAt: String(c.created_at),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const body = await request.json().catch(() => null);
  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || 'Invalid coupon.', 400);
  }

  if (parsed.data.discountType === 'percentage' && parsed.data.discountValue > 90) {
    return apiError('Percentage discount cannot exceed 90%.', 400);
  }

  const basePayload = {
    code: parsed.data.code,
    discount_type: parsed.data.discountType,
    discount_value: parsed.data.discountValue,
    min_order_amount: parsed.data.minOrderAmount,
    is_active: parsed.data.isActive,
    expires_at: parsed.data.expiresAt || null,
  };

  let { data, error } = await auth.admin
    .from('coupons')
    .insert({ ...basePayload, max_uses: parsed.data.maxUses ?? null })
    .select()
    .single();

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    const fallback = await auth.admin.from('coupons').insert(basePayload).select().single();
    data = fallback.data;
    error = fallback.error;
  }

  if (error || !data) {
    logServerError('POST /api/admin/coupons', error);
    return apiError('Unable to create coupon (code may already exist).', 400);
  }

  await recordAuditLog({
    admin: auth.admin,
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: 'coupon.create',
    entityType: 'coupon',
    entityId: String(data.id),
    details: { code: parsed.data.code },
  });

  return apiSuccess({ coupon: data }, 201);
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const body = await request.json().catch(() => null);
  const id = body?.id;
  if (!id) return apiError('Coupon ID required.', 400);

  const updates: Record<string, unknown> = {};
  if (typeof body.isActive === 'boolean') updates.is_active = body.isActive;
  if (body.discountValue !== undefined) updates.discount_value = Number(body.discountValue);
  if (body.minOrderAmount !== undefined) updates.min_order_amount = Number(body.minOrderAmount);

  const { data, error } = await auth.admin
    .from('coupons')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    logServerError('PATCH /api/admin/coupons', error);
    return apiError('Unable to update coupon.', 500);
  }

  await recordAuditLog({
    admin: auth.admin,
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: 'coupon.update',
    entityType: 'coupon',
    entityId: String(id),
    details: updates,
  });

  return apiSuccess({ coupon: data });
}
