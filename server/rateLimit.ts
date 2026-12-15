import type { VercelResponse } from '@vercel/node';
import type { SqlClient } from './db.js';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Distributed Postgres-backed fixed-window rate limiter safe across
 * stateless Vercel serverless instances.
 */
export async function checkRateLimit(
  sql: SqlClient,
  bucketKey: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const safeKey = bucketKey.slice(0, 128);
  const rows = (await sql`
    INSERT INTO rate_limits (bucket_key, count, reset_at)
    VALUES (
      ${safeKey},
      1,
      NOW() + (${windowSeconds} * INTERVAL '1 second')
    )
    ON CONFLICT (bucket_key)
    DO UPDATE SET
      count = CASE
        WHEN rate_limits.reset_at <= NOW() THEN 1
        ELSE rate_limits.count + 1
      END,
      reset_at = CASE
        WHEN rate_limits.reset_at <= NOW()
          THEN NOW() + (${windowSeconds} * INTERVAL '1 second')
        ELSE rate_limits.reset_at
      END
    RETURNING count, EXTRACT(EPOCH FROM (reset_at - NOW()))::integer AS retry_after
  `) as Array<{ count: number; retry_after: number }>;

  // Probabilistically prune expired buckets (~5% of calls) to keep table compact
  if (Math.random() < 0.05) {
    void sql`DELETE FROM rate_limits WHERE reset_at < NOW()`.catch(() => {});
  }

  const row = rows[0];
  const count = row?.count ?? 1;
  const retryAfterSeconds = Math.max(1, row?.retry_after ?? windowSeconds);
  const allowed = count <= limit;

  return {
    allowed,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds,
  };
}

/**
 * Applies a rate limit and writes a 429 response with Retry-After if exceeded.
 * Returns `true` if allowed, `false` if blocked.
 */
export async function enforceRateLimit(
  sql: SqlClient,
  res: VercelResponse,
  bucketKey: string,
  limit: number,
  windowSeconds: number,
  message = 'Too many requests. Please try again shortly.',
): Promise<boolean> {
  const result = await checkRateLimit(sql, bucketKey, limit, windowSeconds);
  if (!result.allowed) {
    res.setHeader('Retry-After', String(result.retryAfterSeconds));
    res.status(429).json({ error: message });
    return false;
  }
  return true;
}
