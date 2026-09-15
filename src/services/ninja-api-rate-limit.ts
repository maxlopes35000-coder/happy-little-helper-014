export type NinjaRateLimitDecision = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 60_000;
const DEFAULT_LIMIT = 120;

export function checkNinjaApiRateLimit(keyId: string, limit = DEFAULT_LIMIT, now = Date.now()): NinjaRateLimitDecision {
  const safeLimit = Number.isInteger(limit) && limit > 0 ? limit : DEFAULT_LIMIT;
  const current = buckets.get(keyId);
  const bucket = !current || current.resetAt <= now
    ? { count: 0, resetAt: now + WINDOW_MS }
    : current;
  bucket.count += 1;
  buckets.set(keyId, bucket);
  if (buckets.size > 10_000) {
    for (const [key, value] of buckets) if (value.resetAt <= now) buckets.delete(key);
  }
  return {
    allowed: bucket.count <= safeLimit,
    limit: safeLimit,
    remaining: Math.max(0, safeLimit - bucket.count),
    resetAt: bucket.resetAt,
  };
}

export function rateLimitHeaders(decision: NinjaRateLimitDecision): Record<string, string> {
  return {
    "x-ratelimit-limit": String(decision.limit),
    "x-ratelimit-remaining": String(decision.remaining),
    "x-ratelimit-reset": String(Math.ceil(decision.resetAt / 1000)),
    ...(decision.allowed ? {} : { "retry-after": String(Math.max(1, Math.ceil((decision.resetAt - Date.now()) / 1000))) }),
  };
}
