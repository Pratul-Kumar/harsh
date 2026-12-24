import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { productAdminSchema } from '@/lib/validations/schemas';
import { getDemoProducts } from '@/data/store';
import type { Product } from '@/types/ecommerce';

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

  if (auth.mode === 'demo') {
    const newProduct: Product = {
      id: `lum-demo-${Date.now().toString(36)}`,
      slug,
      name: parsed.data.name,
      category: parsed.data.category,
      gender: 'unisex',
      subcategory: parsed.data.subcategory,
      description: parsed.data.description,
      details: ['Created in Admin Console (Demo)'],
      images: [
        parsed.data.category === 'shoes'
          ? '/images/products/shoe-loafer-espresso.jpg'
          : '/images/products/slipper-slide-gold.jpg',
      ],
      price: parsed.data.price,
      originalPrice: original,
      discountPercent: discount,
      color: parsed.data.color,
      colorHex: parsed.data.colorHex,
      variants: [
        { size: 'UK 7', sku: `${slug}-7`, stock: 10 },
        { size: 'UK 8', sku: `${slug}-8`, stock: 10 },
        { size: 'UK 9', sku: `${slug}-9`, stock: 10 },
      ],
      status: parsed.data.status,
      isNewArrival: parsed.data.isNewArrival,
      isBestseller: parsed.data.isBestseller,
      popularityScore: 80,
      isSample: true,
      createdAt: new Date().toISOString(),
    };
    getDemoProducts().unshift(newProduct);
    return NextResponse.json({ product: newProduct }, { status: 201 });
  }

  const { data, error } = await auth.admin
    .from('products')
    .insert({
      slug,
      name: parsed.data.name,
      category_slug: parsed.data.category,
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
  return NextResponse.json({ product: data }, { status: 201 });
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

  if (auth.mode === 'demo') {
    const list = getDemoProducts();
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    list.splice(idx, 1);
    return NextResponse.json({ deleted: true });
  }

  const { error } = await auth.admin.from('products').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ deleted: true });
}
