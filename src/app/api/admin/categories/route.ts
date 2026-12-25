import { z } from 'zod';
import { requireAdmin, recordAuditLog } from '@/lib/auth/adminGuard';
import { invalidateStorefrontCache } from '@/lib/cache/redis';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

const categorySchema = z.object({
  id: z.string().trim().optional(),
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens'),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const [{ data: categories, error }, { data: products }] = await Promise.all([
    auth.admin.from('categories').select('*').order('created_at', { ascending: true }),
    auth.admin.from('products').select('id, category_slug'),
  ]);

  if (error) {
    logServerError('GET /api/admin/categories', error);
    return apiError('Unable to load categories.', 500);
  }

  const countMap = new Map<string, number>();
  for (const p of products ?? []) {
    const slug = String(p.category_slug ?? '');
    countMap.set(slug, (countMap.get(slug) ?? 0) + 1);
  }

  return apiSuccess({
    categories: (categories ?? []).map((c) => ({
      id: String(c.id),
      slug: String(c.slug),
      name: String(c.name),
      description: c.description ?? '',
      imageUrl: c.image_url ?? '',
      isActive: c.is_active !== false,
      sortOrder: Number(c.sort_order ?? 0),
      productCount: countMap.get(String(c.slug)) ?? 0,
      createdAt: c.created_at,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const body = await request.json().catch(() => null);
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || 'Invalid category data.', 400);
  }

  const basePayload = {
    slug: parsed.data.slug,
    name: parsed.data.name,
    description: parsed.data.description ?? null,
    image_url: parsed.data.imageUrl || null,
  };

  let { data, error } = await auth.admin
    .from('categories')
    .insert({
      ...basePayload,
      is_active: parsed.data.isActive,
      sort_order: parsed.data.sortOrder,
    })
    .select()
    .single();

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    const fallback = await auth.admin
      .from('categories')
      .insert(basePayload)
      .select()
      .single();
    data = fallback.data;
    error = fallback.error;
  }

  if (error || !data) {
    logServerError('POST /api/admin/categories', error);
    return apiError('Unable to create category (slug may already exist).', 400);
  }

  await recordAuditLog({
    admin: auth.admin,
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: 'category.create',
    entityType: 'category',
    entityId: String(data.id),
    details: { slug: parsed.data.slug, name: parsed.data.name },
  });
  await invalidateStorefrontCache();

  return apiSuccess({ category: data }, 201);
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const body = await request.json().catch(() => null);
  const id = body?.id;
  if (!id || typeof id !== 'string') {
    return apiError('Category ID is required.', 400);
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.name === 'string' && body.name.trim()) updates.name = body.name.trim();
  if (typeof body.description === 'string') updates.description = body.description.trim();
  if (typeof body.imageUrl === 'string') updates.image_url = body.imageUrl.trim() || null;
  if (typeof body.isActive === 'boolean') updates.is_active = body.isActive;
  if (body.sortOrder !== undefined) updates.sort_order = Number(body.sortOrder) || 0;

  let { data, error } = await auth.admin
    .from('categories')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    delete updates.is_active;
    delete updates.sort_order;
    const fallback = await auth.admin
      .from('categories')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    data = fallback.data;
    error = fallback.error;
  }

  if (error) {
    logServerError('PATCH /api/admin/categories', error);
    return apiError('Unable to update category.', 500);
  }

  await recordAuditLog({
    admin: auth.admin,
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: 'category.update',
    entityType: 'category',
    entityId: id,
    details: { fields: Object.keys(updates) },
  });
  await invalidateStorefrontCache();

  return apiSuccess({ category: data });
}
