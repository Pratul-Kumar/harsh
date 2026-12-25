import { redisIncrWindow } from '@/lib/cache/redis';

interface LocalBucket {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __lumisoleRateLimitMap?: Map<string, LocalBucket>;
};

function getLocalMap(): Map<string, LocalBucket> {
  if (!globalForRateLimit.__lumisoleRateLimitMap) {
    globalForRateLimit.__lumisoleRateLimitMap = new Map();
  }
  return globalForRateLimit.__lumisoleRateLimitMap;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

export async function checkRateLimit(params: {
  request: Request;
  scope: string;
  maxRequests: number;
  windowSeconds: number;
}): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  const { request, scope, maxRequests, windowSeconds } = params;
  const ip = getClientIp(request);
  const key = `lumisole:rl:${scope}:${ip}`;

  const redisCount = await redisIncrWindow(key, windowSeconds);
  if (redisCount !== null) {
    const allowed = redisCount <= maxRequests;
    return {
      allowed,
      remaining: Math.max(0, maxRequests - redisCount),
      retryAfterSeconds: allowed ? 0 : windowSeconds,
    };
  }

  // In-memory fallback when Redis is unavailable
  const map = getLocalMap();
  const now = Date.now();
  const existing = map.get(key);
  if (!existing || existing.resetAt <= now) {
    map.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true, remaining: maxRequests - 1, retryAfterSeconds: 0 };
  }

  existing.count += 1;
  const allowed = existing.count <= maxRequests;
  const retryAfterSeconds = allowed
    ? 0
    : Math.max(1, Math.ceil((existing.resetAt - now) / 1000));

  return {
    allowed,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds,
  };
}
