import { SAMPLE_PRODUCTS } from '@/data/products';
import { getDemoProducts } from '@/data/store';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getOrSetStorefrontCache } from '@/lib/cache/redis';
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

  const dbVariantsBySize = new Map(
    (row.product_variants ?? []).map((v) => [v.size, v])
  );

  let variants: ProductVariant[] = [];
  if (sampleMatch && sampleMatch.variants.length > 0) {
    variants = sampleMatch.variants.map((sv) => {
      const dbv = dbVariantsBySize.get(sv.size);
      if (!dbv) return sv;
      return {
        id: dbv.id,
        size: dbv.size,
        colour: dbv.colour ?? row.color,
        sku: dbv.sku ?? sv.sku,
        stock: Number(dbv.stock ?? 0),
        reservedQuantity: Number(dbv.reserved_quantity ?? 0),
        lowStockThreshold: Number(dbv.low_stock_threshold ?? 5),
        isActive: Boolean(dbv.is_active ?? true),
      };
    });
    for (const dbv of row.product_variants ?? []) {
      if (!variants.some((v) => v.size === dbv.size)) {
        variants.push({
          id: dbv.id,
          size: dbv.size,
          colour: dbv.colour ?? row.color,
          sku: dbv.sku ?? `${row.slug.slice(0, 6).toUpperCase()}-${dbv.size}`,
          stock: Number(dbv.stock ?? 0),
          reservedQuantity: Number(dbv.reserved_quantity ?? 0),
          lowStockThreshold: Number(dbv.low_stock_threshold ?? 5),
          isActive: Boolean(dbv.is_active ?? true),
        });
      }
    }
  } else if (row.product_variants && row.product_variants.length > 0) {
    variants = row.product_variants.map((v) => ({
      id: v.id,
      size: v.size,
      colour: v.colour ?? row.color,
      sku: v.sku ?? `${row.slug.slice(0, 6).toUpperCase()}-${v.size}`,
      stock: Number(v.stock ?? 0),
      reservedQuantity: Number(v.reserved_quantity ?? 0),
      lowStockThreshold: Number(v.low_stock_threshold ?? 5),
      isActive: Boolean(v.is_active ?? true),
    }));
  }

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
  const { data } = await getOrSetStorefrontCache(
    (ver) => `lumisole:products:all:v${ver}`,
    120,
    async () => {
      const client = createAdminSupabaseClient() ?? (await createServerSupabaseClient());
      if (client) {
        const { data: rows, error } = await client
          .from('products')
          .select('*, product_images(*), product_variants(*)')
          .eq('status', 'active')
          .order('created_at', { ascending: false });

        if (!error && rows && rows.length > 0) {
          return (rows as DbProductRow[]).map(mapDbProduct);
        }
      }
      return getDemoProducts();
    }
  );
  return data;
}

export async function getLiveProductBySlug(slug: string): Promise<Product | null> {
  const { data } = await getOrSetStorefrontCache(
    (ver) => `lumisole:product:${slug}:v${ver}`,
    120,
    async () => {
      const client = createAdminSupabaseClient() ?? (await createServerSupabaseClient());
      if (client) {
        const { data: row, error } = await client
          .from('products')
          .select('*, product_images(*), product_variants(*)')
          .eq('slug', slug)
          .maybeSingle();

        if (!error && row) {
          return mapDbProduct(row as DbProductRow);
        }
      }
      return getDemoProducts().find((p) => p.slug === slug) ?? null;
    }
  );
  return data;
}
