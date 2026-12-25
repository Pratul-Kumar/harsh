import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCacheMetrics,
  getOrSetStorefrontCache,
  invalidateStorefrontCache,
  isRedisConfigured,
  resetCacheMetrics,
} from '../src/lib/cache/redis';
import { checkRateLimit } from '../src/lib/security/rateLimit';
import { GET as getProductsApi } from '../src/app/api/products/route';

test('Redis cache falls back gracefully when unconfigured and invalidates by version when mocked', async () => {
  const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const prevFetch = globalThis.fetch;

  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  resetCacheMetrics();

  try {
    assert.equal(isRedisConfigured(), false);
    const fb = await getOrSetStorefrontCache(
      (v) => `test:k:v${v}`,
      60,
      async () => ({ items: [1, 2, 3] })
    );
    assert.equal(fb.cacheStatus, 'fallback');
    assert.deepEqual(fb.data, { items: [1, 2, 3] });

    // Mock Upstash REST Redis
    const kv = new Map<string, string>();
    process.env.UPSTASH_REDIS_REST_URL = 'https://mock-redis.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-token';
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      const args = JSON.parse(String(init?.body ?? '[]')) as Array<string | number>;
      const cmd = String(args[0]).toUpperCase();
      const key = String(args[1]);
      if (cmd === 'GET') {
        return new Response(JSON.stringify({ result: kv.get(key) ?? null }), { status: 200 });
      }
      if (cmd === 'SET') {
        kv.set(key, String(args[2]));
        return new Response(JSON.stringify({ result: 'OK' }), { status: 200 });
      }
      if (cmd === 'INCR') {
        const next = Number(kv.get(key) ?? '0') + 1;
        kv.set(key, String(next));
        return new Response(JSON.stringify({ result: next }), { status: 200 });
      }
      return new Response(JSON.stringify({ result: 1 }), { status: 200 });
    }) as typeof fetch;

    let fetchCount = 0;
    const miss = await getOrSetStorefrontCache(
      (v) => `prod:v${v}`,
      60,
      async () => {
        fetchCount += 1;
        return { ok: fetchCount };
      }
    );
    assert.equal(miss.cacheStatus, 'miss');
    assert.equal(fetchCount, 1);

    const hit = await getOrSetStorefrontCache(
      (v) => `prod:v${v}`,
      60,
      async () => {
        fetchCount += 1;
        return { ok: fetchCount };
      }
    );
    assert.equal(hit.cacheStatus, 'hit');
    assert.equal(fetchCount, 1, 'Cache hit should not re-run fetcher');

    await invalidateStorefrontCache();
    const afterInvalidate = await getOrSetStorefrontCache(
      (v) => `prod:v${v}`,
      60,
      async () => {
        fetchCount += 1;
        return { ok: fetchCount };
      }
    );
    assert.equal(afterInvalidate.cacheStatus, 'miss');
    assert.equal(fetchCount, 2, 'Cache invalidation should force fresh fetch');

    const metrics = getCacheMetrics();
    assert.equal(metrics.hits, 1);
    assert.equal(metrics.misses, 2);
  } finally {
    globalThis.fetch = prevFetch;
    if (prevUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = prevUrl;
    if (prevToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
  }
});

test('Rate limiter enforces maxRequests window and blocks excess requests', async () => {
  const scope = `test_rl_${Date.now()}`;
  const req = new Request('http://localhost/api/products', {
    headers: { 'x-forwarded-for': '203.0.113.42' },
  });

  const r1 = await checkRateLimit({ request: req, scope, maxRequests: 2, windowSeconds: 60 });
  const r2 = await checkRateLimit({ request: req, scope, maxRequests: 2, windowSeconds: 60 });
  const r3 = await checkRateLimit({ request: req, scope, maxRequests: 2, windowSeconds: 60 });

  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
  assert.ok(r3.retryAfterSeconds >= 1);
});

test('GET /api/products supports cursor-based pagination, filtering, and sorting', async () => {
  const res1 = await getProductsApi(
    new Request('http://localhost/api/products?limit=4&sort=price_asc', {
      headers: { 'x-forwarded-for': '198.51.100.1' },
    })
  );
  assert.equal(res1.status, 200);
  const body1 = await res1.json();
  assert.equal(body1.products.length, 4);
  assert.equal(body1.pagination.hasMore, true);
  assert.ok(body1.pagination.nextCursor);
  assert.ok(body1.products[0].price <= body1.products[1].price);

  const res2 = await getProductsApi(
    new Request(
      `http://localhost/api/products?limit=4&sort=price_asc&cursor=${encodeURIComponent(
        body1.pagination.nextCursor
      )}`,
      { headers: { 'x-forwarded-for': '198.51.100.2' } }
    )
  );
  assert.equal(res2.status, 200);
  const body2 = await res2.json();
  assert.equal(body2.products.length, 4);
  assert.notEqual(body2.products[0].id, body1.products[0].id);
});
