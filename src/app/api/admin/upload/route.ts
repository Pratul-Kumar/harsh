import { requireAdmin, recordAuditLog } from '@/lib/auth/adminGuard';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);
const MAX_BYTES = 4 * 1024 * 1024;
const STORAGE_BUCKET = 'product-images';

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return apiError(auth.error, auth.status);
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return apiError('Please select an image file to upload.', 400);
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return apiError(
        'Unsupported format. Please upload JPG, PNG, WebP, or AVIF.',
        400
      );
    }

    if (file.size > MAX_BYTES) {
      return apiError('Image must be 4 MB or smaller.', 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext =
      file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'jpg';
    const filePath = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: uploadError } = await auth.admin.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      logServerError('POST /api/admin/upload storage', uploadError);
      return apiError(
        `Storage upload failed. Ensure the "${STORAGE_BUCKET}" public bucket exists in Supabase Storage.`,
        500
      );
    }

    const {
      data: { publicUrl },
    } = auth.admin.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);

    await recordAuditLog({
      admin: auth.admin,
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: 'media.upload',
      entityType: 'storage',
      entityId: filePath,
      details: { size: file.size, contentType: file.type },
    });

    return apiSuccess({ url: publicUrl, storage: 'supabase' }, 201);
  } catch (err) {
    logServerError('POST /api/admin/upload', err);
    return apiError('Unable to process image upload.', 400);
  }
}
