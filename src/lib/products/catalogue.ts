import { SAMPLE_PRODUCTS } from '@/data/products';
import { getDemoProducts } from '@/data/store';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { CategorySlug, GenderSlug, Product, ProductVariant } from '@/types/ecommerce';

interface DbVariantRow {
  id: string;
  size: string;
  colour?: string | null;
  sku?: string | null;
  stock?: number | null;
  reserved_quantity?: number | null;
  low_stock_threshold?: number | null;
  is_active?: boolean | null;
}

interface DbImageRow {
  url: string;
  sort_order?: number | null;
}

interface DbProductRow {
  id: string;
  slug: string;
  name: string;
  category_slug: string;
  gender?: string | null;
  subcategory: string;
  description: string;
  price: number;
  original_price?: number | null;
  discount_percent?: number | null;
  color: string;
  color_hex?: string | null;
  status: string;
  is_new_arrival?: boolean | null;
  is_bestseller?: boolean | null;
  is_sample?: boolean | null;
  popularity_score?: number | null;
  created_at: string;
  product_images?: DbImageRow[];
  product_variants?: DbVariantRow[];
}

function mapDbProduct(row: DbProductRow): Product {
  const sampleMatch = SAMPLE_PRODUCTS.find((s) => s.slug === row.slug);

  const images =
    row.product_images && row.product_images.length > 0
      ? [...row.product_images]
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
          .map((i) => i.url)
      : sampleMatch?.images ?? ['/images/products/shoe-loafer-espresso.jpg'];

  const variants: ProductVariant[] =
    row.product_variants && row.product_variants.length > 0
      ? row.product_variants.map((v) => ({
          id: v.id,
          size: v.size,
          colour: v.colour ?? row.color,
          sku: v.sku ?? `${row.slug.slice(0, 6).toUpperCase()}-${v.size}`,
          stock: Number(v.stock ?? 0),
          reservedQuantity: Number(v.reserved_quantity ?? 0),
          lowStockThreshold: Number(v.low_stock_threshold ?? 5),
          isActive: Boolean(v.is_active ?? true),
        }))
      : sampleMatch?.variants ?? [];

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: (row.category_slug === 'slippers' ? 'slippers' : 'shoes') as CategorySlug,
    gender: (row.gender === 'men' || row.gender === 'women' ? row.gender : 'unisex') as GenderSlug,
    subcategory: row.subcategory,
    description: row.description,
    details: sampleMatch?.details ?? [],
    images,
    price: Number(row.price),
    originalPrice: row.original_price ? Number(row.original_price) : undefined,
    discountPercent: Number(row.discount_percent ?? 0),
    color: row.color,
    colorHex: row.color_hex ?? '#44372D',
    variants,
    status: (row.status as Product['status']) || 'active',
    isNewArrival: Boolean(row.is_new_arrival),
    isBestseller: Boolean(row.is_bestseller),
    popularityScore: Number(row.popularity_score ?? 0),
    isSample: Boolean(row.is_sample),
    createdAt: row.created_at,
  };
}

export async function getLiveProducts(): Promise<Product[]> {
  const client = createAdminSupabaseClient() ?? (await createServerSupabaseClient());
  if (client) {
    const { data, error } = await client
      .from('products')
      .select('*, product_images(*), product_variants(*)')
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      return (data as DbProductRow[]).map(mapDbProduct);
    }
  }
  return getDemoProducts();
}

export async function getLiveProductBySlug(slug: string): Promise<Product | null> {
  const client = createAdminSupabaseClient() ?? (await createServerSupabaseClient());
  if (client) {
    const { data, error } = await client
      .from('products')
      .select('*, product_images(*), product_variants(*)')
      .eq('slug', slug)
      .maybeSingle();

    if (!error && data) {
      return mapDbProduct(data as DbProductRow);
    }
  }
  return getDemoProducts().find((p) => p.slug === slug) ?? null;
}
