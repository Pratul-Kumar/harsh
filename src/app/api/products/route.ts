import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getDemoProducts } from '@/data/store';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const gender = searchParams.get('gender');

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    let query = supabase
      .from('products')
      .select('*, product_images(*), product_variants(*)')
      .eq('status', 'active');

    if (category === 'shoes' || category === 'slippers') {
      query = query.eq('category_slug', category);
    }

    const { data, error } = await query.order('created_at', { ascending: false });
    if (!error && data && data.length > 0) {
      return NextResponse.json({ products: data, source: 'supabase' });
    }
  }

  let list = getDemoProducts().filter((p) => p.status === 'active');
  if (category === 'shoes' || category === 'slippers') {
    list = list.filter((p) => p.category === category);
  }
  if (gender === 'men' || gender === 'women') {
    list = list.filter((p) => p.gender === gender || p.gender === 'unisex');
  }

  return NextResponse.json({ products: list, source: 'sample' });
}
