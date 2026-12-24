import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { productAdminSchema } from '@/lib/validations/schemas';

async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  const admin = createAdminSupabaseClient();

  if (!supabase || !admin) {
    return {
      ok: false as const,
      status: 503,
      error: 'Supabase authentication is not configured on this server.',
    };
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

  return { ok: true as const, admin };
}

function isValidImageUrl(val: string): boolean {
  const trimmed = val.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  );
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = productAdminSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid product payload' },
      { status: 400 }
    );
  }

  const slug = `${parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;

  const original = parsed.data.originalPrice ?? parsed.data.price;
  const discount =
    original > parsed.data.price
      ? Math.round(((original - parsed.data.price) / original) * 100)
      : 0;

  const images = (parsed.data.images ?? []).filter(isValidImageUrl);

  const { data, error } = await auth.admin
    .from('products')
    .insert({
      slug,
      name: parsed.data.name,
      category_slug: parsed.data.category,
      gender: parsed.data.gender,
      subcategory: parsed.data.subcategory,
      description: parsed.data.description,
      price: parsed.data.price,
      original_price: original,
      discount_percent: discount,
      color: parsed.data.color,
      color_hex: parsed.data.colorHex,
      status: parsed.data.status,
      is_new_arrival: parsed.data.isNewArrival,
      is_bestseller: parsed.data.isBestseller,
      is_sample: false,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (images.length > 0) {
    await auth.admin.from('product_images').insert(
      images.map((url, idx) => ({
        product_id: data.id,
        url,
        alt_text: parsed.data.name,
        sort_order: idx,
      }))
    );
  }

  return NextResponse.json({ product: { ...data, images } }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const { id, images } = body;

    if (!id || !Array.isArray(images) || images.length === 0) {
      return NextResponse.json(
        { error: 'Product ID and at least one image are required.' },
        { status: 400 }
      );
    }

    const sanitized = images
      .filter((u): u is string => typeof u === 'string' && isValidImageUrl(u))
      .map((u) => u.trim());

    if (sanitized.length === 0) {
      return NextResponse.json(
        { error: 'No valid image URLs provided.' },
        { status: 400 }
      );
    }

    await auth.admin.from('product_images').delete().eq('product_id', id);
    const { error } = await auth.admin.from('product_images').insert(
      sanitized.map((url, idx) => ({
        product_id: id,
        url,
        sort_order: idx,
      }))
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ id, images: sanitized });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Product ID required' }, { status: 400 });
  }

  const { error } = await auth.admin.from('products').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ deleted: true });
}
