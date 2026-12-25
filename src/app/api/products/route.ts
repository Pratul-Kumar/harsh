import { getLiveProducts } from '@/lib/products/catalogue';
import { checkRateLimit } from '@/lib/security/rateLimit';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 24;

export async function GET(request: Request) {
  try {
    const rl = await checkRateLimit({
      request,
      scope: 'products_search',
      maxRequests: 60,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return apiError('Too many requests. Please slow down.', 429);
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const gender = searchParams.get('gender');
    const q = searchParams.get('q')?.trim().toLowerCase() ?? '';
    const sort = searchParams.get('sort') ?? 'newest';
    const cursor = searchParams.get('cursor');
    const rawLimit = Number(searchParams.get('limit') ?? DEFAULT_LIMIT);
    const limit = Number.isFinite(rawLimit)
      ? Math.max(1, Math.min(Math.floor(rawLimit), MAX_LIMIT))
      : DEFAULT_LIMIT;

    let list = (await getLiveProducts()).filter((p) => p.status === 'active');

    if (category === 'shoes' || category === 'slippers') {
      list = list.filter((p) => p.category === category);
    }
    if (gender === 'men' || gender === 'women') {
      list = list.filter((p) => p.gender === gender || p.gender === 'unisex');
    }
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          p.color.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.gender.toLowerCase().includes(q)
      );
    }

    if (sort === 'price_asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sort === 'price_desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (sort === 'popular') {
      list = [...list].sort((a, b) => b.popularityScore - a.popularityScore);
    }

    let startIndex = 0;
    if (cursor) {
      const idx = list.findIndex((p) => p.id === cursor);
      if (idx >= 0) {
        startIndex = idx + 1;
      }
    }

    const page = list.slice(startIndex, startIndex + limit);
    const hasMore = startIndex + limit < list.length;
    const nextCursor = hasMore && page.length > 0 ? page[page.length - 1].id : null;

    return apiSuccess({
      products: page,
      pagination: {
        limit,
        total: list.length,
        hasMore,
        nextCursor,
      },
    });
  } catch (err) {
    logServerError('GET /api/products', err);
    return apiError('Unable to load products.', 500);
  }
}
