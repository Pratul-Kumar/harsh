import { revalidatePath } from 'next/cache';
import { requireAdmin, recordAuditLog } from '@/lib/auth/adminGuard';
import { invalidateStorefrontCache } from '@/lib/cache/redis';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

const DEFAULT_SETTINGS: Record<string, Record<string, unknown>> = {
  homepage: {
    announcementText:
      'DISCOVER EVERYDAY ELEGANCE ✦ COMPLIMENTARY SHIPPING ON ORDERS ABOVE ₹999',
    heroEyebrow: 'Indian Footwear House',
    heroHeadline: 'Step Into Your Style.',
    heroSubheadline:
      'Where timeless design meets everyday comfort. Discover footwear thoughtfully designed for every step.',
    heroImage: '/images/campaigns/hero-footwear.jpg',
    storyHeadline: 'Elegance in Every Step.',
    editorialHeadline: 'Designed to Move With You.',
  },
  store_public: {
    storeName: 'LUMISOLE',
    supportEmail: 'concierge@lumisole.in',
    freeShippingThreshold: 999,
    standardShippingFee: 149,
    gstRatePercent: 12,
    returnWindowDays: 7,
    codEnabled: true,
    onlinePaymentsEnabled: false,
  },
};

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const scope = new URL(request.url).searchParams.get('scope') || 'store_public';
  const key = scope === 'homepage' ? 'homepage' : 'store_public';

  const { data, error } = await auth.admin
    .from('store_settings')
    .select('value, updated_at')
    .eq('key', key)
    .maybeSingle();

  if (error) {
    if (error.code === '42P01' || error.code === 'PGRST205') {
      return apiSuccess({ settings: DEFAULT_SETTINGS[key], tableMissing: true });
    }
    logServerError('GET /api/admin/settings', error);
    return apiError('Unable to load settings.', 500);
  }

  return apiSuccess({
    settings: { ...DEFAULT_SETTINGS[key], ...(data?.value ?? {}) },
    updatedAt: data?.updated_at ?? null,
    tableMissing: false,
  });
}

export async function PUT(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const body = await request.json().catch(() => null);
  const key = body?.scope === 'homepage' ? 'homepage' : 'store_public';
  const value = body?.settings;

  if (!value || typeof value !== 'object') {
    return apiError('Invalid settings payload.', 400);
  }

  const { error } = await auth.admin.from('store_settings').upsert(
    {
      key,
      value,
      updated_by: auth.user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );

  if (error) {
    if (error.code === '42P01' || error.code === 'PGRST205') {
      return apiError(
        'Please run supabase/migrations/006_admin_overhaul.sql in Supabase SQL Editor to persist settings.',
        503
      );
    }
    logServerError('PUT /api/admin/settings', error);
    return apiError('Unable to save settings.', 500);
  }

  await recordAuditLog({
    admin: auth.admin,
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: `settings.update.${key}`,
    entityType: 'store_settings',
    entityId: key,
  });
  await invalidateStorefrontCache();
  revalidatePath('/', 'layout');

  return apiSuccess({ saved: true, settings: value });
}
