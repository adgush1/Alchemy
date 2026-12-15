import { createHmac } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const MAX_JSON_BODY_BYTES = 32 * 1024; // 32 KB

/**
 * Sets strict defensive HTTP headers on all API responses.
 */
export function applyApiSecurityHeaders(res: VercelResponse): void {
  res.setHeader('Cache-Control', 'no-store, max-age=0, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; frame-ancestors 'none'",
  );
}

function getHeaderValue(
  req: VercelRequest,
  name: string,
): string | undefined {
  const raw = req.headers[name.toLowerCase()];
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw) && raw.length > 0) return raw[0];
  return undefined;
}

function isLocalHost(host: string): boolean {
  const lower = host.toLowerCase();
  return (
    lower === 'localhost' ||
    lower.startsWith('localhost:') ||
    lower === '127.0.0.1' ||
    lower.startsWith('127.0.0.1:') ||
    lower === '[::1]' ||
    lower.startsWith('[::1]:')
  );
}

function extractOriginHost(urlStr: string): { host: string; protocol: string } | null {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return {
      host: parsed.host.toLowerCase(),
      protocol: parsed.protocol,
    };
  } catch {
    return null;
  }
}

/**
 * Enforces CSRF, Content-Type, Fetch Metadata, Origin/Referer, and payload-size
 * defenses on state-changing API requests (POST, PATCH, PUT, DELETE).
 *
 * Returns `true` if the request passes all checks, or writes an error response
 * and returns `false`.
 */
export function verifyMutatingRequest(
  req: VercelRequest,
  res: VercelResponse,
  isProd: boolean,
): boolean {
  // 1. Reject oversized payloads before processing
  const contentLengthHeader = getHeaderValue(req, 'content-length');
  if (contentLengthHeader) {
    const declaredBytes = Number(contentLengthHeader);
    if (!Number.isFinite(declaredBytes) || declaredBytes < 0 || declaredBytes > MAX_JSON_BODY_BYTES) {
      res.status(413).json({ error: 'Request payload is too large.' });
      return false;
    }
  }

  // 2. Enforce JSON Content-Type (blocks simple cross-site HTML form CSRF)
  const contentType = (getHeaderValue(req, 'content-type') ?? '').toLowerCase();
  if (!contentType.startsWith('application/json')) {
    res.status(415).json({ error: 'Content-Type must be application/json.' });
    return false;
  }

  // 3. Enforce custom anti-CSRF header (triggers CORS preflight; unsendable by plain forms)
  const clientHeader = getHeaderValue(req, 'x-concoct-request');
  if (clientHeader !== '1') {
    res.status(403).json({ error: 'Forbidden request.' });
    return false;
  }

  // 4. Fetch Metadata check when sent by modern browsers
  const secFetchSite = getHeaderValue(req, 'sec-fetch-site')?.toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    res.status(403).json({ error: 'Cross-site requests are not permitted.' });
    return false;
  }

  // 5. Verify Origin (or Referer fallback) matches request Host
  const expectedHost = (
    getHeaderValue(req, 'x-forwarded-host') ??
    getHeaderValue(req, 'host') ??
    ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();

  const originHeader = getHeaderValue(req, 'origin');
  const refererHeader = getHeaderValue(req, 'referer');
  const sourceHeader = originHeader || refererHeader;

  if (!expectedHost || !sourceHeader) {
    res.status(403).json({ error: 'Missing request origin.' });
    return false;
  }

  const parsedSource = extractOriginHost(sourceHeader);
  if (!parsedSource || parsedSource.host !== expectedHost) {
    res.status(403).json({ error: 'Invalid request origin.' });
    return false;
  }

  if (isProd && parsedSource.protocol !== 'https:' && !isLocalHost(expectedHost)) {
    res.status(403).json({ error: 'HTTPS origin required.' });
    return false;
  }

  // 6. Enforce serialized body size limit as fallback when Content-Length was absent
  if (req.body !== undefined && req.body !== null) {
    try {
      const approxBytes = Buffer.byteLength(
        typeof req.body === 'string' ? req.body : JSON.stringify(req.body),
        'utf8',
      );
      if (approxBytes > MAX_JSON_BODY_BYTES) {
        res.status(413).json({ error: 'Request payload is too large.' });
        return false;
      }
    } catch {
      res.status(400).json({ error: 'Invalid JSON body.' });
      return false;
    }
  }

  return true;
}

/**
 * Extracts a plain JSON object body, rejecting arrays and primitives.
 */
export function getJsonObjectBody(req: VercelRequest): Record<string, unknown> | null {
  if (req.body === undefined || req.body === null) return {};
  if (typeof req.body !== 'object' || Array.isArray(req.body)) {
    return null;
  }
  return req.body as Record<string, unknown>;
}

/**
 * Privacy-preserving client IP hash keyed with the server secret for rate limiting.
 */
export function getClientIpHash(req: VercelRequest, secret: string): string {
  const vercelForwarded = getHeaderValue(req, 'x-vercel-forwarded-for');
  const realIp = getHeaderValue(req, 'x-real-ip');
  const forwarded = getHeaderValue(req, 'x-forwarded-for');

  const rawIp = (
    vercelForwarded?.split(',')[0] ??
    realIp ??
    forwarded?.split(',')[0] ??
    'unknown'
  )
    .trim()
    .slice(0, 64);

  return createHmac('sha256', secret)
    .update(`ip:${rawIp}`)
    .digest('base64url')
    .slice(0, 24);
}

/**
 * Strips control chars, Unicode BiDi overrides, and zero-width chars from display names.
 */
export function sanitizeDisplayName(raw: string): string {
  return raw
    // Remove C0/C1 control characters and DEL
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
    // Remove Unicode BiDi override/isolate & zero-width spoofing chars
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 32);
}

export function isValidInviteCode(code: string): boolean {
  return /^[A-Za-z0-9_-]{8,32}$/.test(code);
}

export function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

/**
 * Validates that a string is a real YYYY-MM-DD calendar date.
 */
export function isValidDateKey(dateKey: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 2026 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() + 1 === month &&
    dt.getUTCDate() === day
  );
}

/**
 * Verifies a daily score dateKey falls within ±1 calendar day of UTC today,
 * covering all global timezones (UTC-12 through UTC+14) while blocking
 * backdating or future-date leaderboard manipulation.
 */
export function isDateKeyWithinDailyWindow(
  dateKey: string,
  now: Date = new Date(),
): boolean {
  if (!isValidDateKey(dateKey)) return false;
  const [y, m, d] = dateKey.split('-').map(Number);
  const targetMs = Date.UTC(y, m - 1, d);
  const todayUtcMs = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const diffDays = Math.round((targetMs - todayUtcMs) / 86_400_000);
  return diffDays >= -1 && diffDays <= 1;
}

export function getPgErrorCode(err: unknown): string | null {
  if (err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string') {
    return (err as { code: string }).code;
  }
  return null;
}
