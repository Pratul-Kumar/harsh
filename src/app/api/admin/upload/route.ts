import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);
const MAX_BYTES = 4 * 1024 * 1024; // 4 MB
const STORAGE_BUCKET = 'product-images';

async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  const admin = createAdminSupabaseClient();

  if (!supabase || !admin) {
    const cookieStore = await cookies();
    if (cookieStore.get('lumisole_admin_demo')?.value === '1') {
      return { ok: true as const, mode: 'demo' as const };
    }
    return { ok: false as const, status: 401, error: 'Admin authentication required.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false as const, status: 401, error: 'Authentication required.' };
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return { ok: false as const, status: 403, error: 'Administrator privileges required.' };
  }

  return { ok: true as const, mode: 'supabase' as const, admin };
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Please select an image file to upload.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported format. Please upload JPG, PNG, WebP, or AVIF.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Image must be 4 MB or smaller.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'jpg';
    const filePath = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    if (auth.mode === 'supabase') {
      const { error: uploadError } = await auth.admin.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, buffer, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        return NextResponse.json(
          {
            error: `Storage upload failed: ${uploadError.message}. Ensure the "${STORAGE_BUCKET}" public bucket exists in Supabase Storage.`,
          },
          { status: 500 }
        );
      }

      const {
        data: { publicUrl },
      } = auth.admin.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);

      return NextResponse.json({ url: publicUrl, storage: 'supabase' }, { status: 201 });
    }

    // Demo mode (read-only serverless filesystem safe): return validated Data URL
    const dataUrl = `data:${file.type};base64,${buffer.toString('base64')}`;
    return NextResponse.json(
      { url: dataUrl, storage: 'demo', filename: file.name },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Unable to process image upload.' },
      { status: 400 }
    );
  }
}
