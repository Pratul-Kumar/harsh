const STOREFRONT_VERSION_KEY = 'lumisole:storefront:version';

const globalCache = globalThis as unknown as {
  __lumisoleLocalVersion?: number;
  __lumisoleCacheStats?: { hits: number; misses: number; fallbacks: number };
};

function getStats() {
  if (!globalCache.__lumisoleCacheStats) {
    globalCache.__lumisoleCacheStats = { hits: 0, misses: 0, fallbacks: 0 };
  }
  return globalCache.__lumisoleCacheStats;
}

export function getCacheMetrics() {
  return { ...getStats() };
}

export function resetCacheMetrics() {
  globalCache.__lumisoleCacheStats = { hits: 0, misses: 0, fallbacks: 0 };
}

export function isRedisConfigured(): boolean {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return Boolean(
    url &&
      token &&
      url.startsWith('https://') &&
      !url.includes('[SENSITIVE]') &&
      !token.includes('[SENSITIVE]')
  );
}

async function upstashCommand<T = unknown>(
  args: Array<string | number>
): Promise<{ ok: true; result: T } | { ok: false }> {
  if (!isRedisConfigured()) {
    return { ok: false };
  }

  try {
    const res = await fetch(process.env.UPSTASH_REDIS_REST_URL!, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN!}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
      cache: 'no-store',
      signal: AbortSignal.timeout(1500),
    });

    if (!res.ok) {
      return { ok: false };
    }
    const payload = (await res.json()) as { result?: T; error?: string };
    if (payload.error) {
      return { ok: false };
    }
    return { ok: true, result: payload.result as T };
  } catch {
    return { ok: false };
  }
}

export async function redisGet<T>(key: string): Promise<T | null> {
  const res = await upstashCommand<string | null>(['GET', key]);
  if (!res.ok || res.result === null || res.result === undefined) {
    return null;
  }
  try {
    return JSON.parse(res.result) as T;
  } catch {
    return null;
  }
}

export async function redisSet(
  key: string,
  value: unknown,
  ttlSeconds: number
): Promise<boolean> {
  const serialized = JSON.stringify(value);
  const res = await upstashCommand(['SET', key, serialized, 'EX', Math.max(1, ttlSeconds)]);
  return res.ok;
}

export async function redisIncrWindow(
  key: string,
  windowSeconds: number
): Promise<number | null> {
  const incrRes = await upstashCommand<number>(['INCR', key]);
  if (!incrRes.ok) return null;
  if (incrRes.result === 1) {
    await upstashCommand(['EXPIRE', key, Math.max(1, windowSeconds)]);
  }
  return Number(incrRes.result);
}

export async function getStorefrontCacheVersion(): Promise<string> {
  if (isRedisConfigured()) {
    const res = await upstashCommand<string | null>(['GET', STOREFRONT_VERSION_KEY]);
    if (res.ok && res.result) {
      return String(res.result);
    }
    if (res.ok && !res.result) {
      await upstashCommand(['SET', STOREFRONT_VERSION_KEY, '1']);
      return '1';
    }
  }
  if (!globalCache.__lumisoleLocalVersion) {
    globalCache.__lumisoleLocalVersion = 1;
  }
  return String(globalCache.__lumisoleLocalVersion);
}

export async function invalidateStorefrontCache(): Promise<void> {
  globalCache.__lumisoleLocalVersion = (globalCache.__lumisoleLocalVersion ?? 1) + 1;
  if (isRedisConfigured()) {
    await upstashCommand(['INCR', STOREFRONT_VERSION_KEY]);
  }
}

export async function getOrSetStorefrontCache<T>(
  keyBuilder: (version: string) => string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<{ data: T; cacheStatus: 'hit' | 'miss' | 'fallback' }> {
  const stats = getStats();
  if (!isRedisConfigured()) {
    stats.fallbacks += 1;
    const data = await fetcher();
    return { data, cacheStatus: 'fallback' };
  }

  try {
    const version = await getStorefrontCacheVersion();
    const key = keyBuilder(version);
    const cached = await redisGet<T>(key);
    if (cached !== null) {
      stats.hits += 1;
      return { data: cached, cacheStatus: 'hit' };
    }

    stats.misses += 1;
    const data = await fetcher();
    await redisSet(key, data, ttlSeconds);
    return { data, cacheStatus: 'miss' };
  } catch {
    stats.fallbacks += 1;
    const data = await fetcher();
    return { data, cacheStatus: 'fallback' };
  }
}
