import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { SqlClient } from './db.js';
import { sanitizeDisplayName } from './security.js';

export const SESSION_COOKIE_NAME = 'cc_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 60; // 60-day sliding idle window
export const SESSION_ABSOLUTE_TTL_SECONDS = 60 * 60 * 24 * 365; // 1-year absolute cap
export const SESSION_REFRESH_INTERVAL_SECONDS = 60 * 60 * 24; // Refresh DB/cookie at most once per 24h
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 } as const;
const SCRYPT_KEY_LENGTH = 64;
const MAX_GOOGLE_TOKEN_LENGTH = 8192;
const GOOGLE_ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);

// Precomputed dummy scrypt hash used to equalize login timing when a user does not exist
let cachedDummyHash: string | null = null;
function getDummyPasswordHash(): string {
  if (!cachedDummyHash) {
    cachedDummyHash = hashPassword('concoct-dummy-timing-guard-value');
  }
  return cachedDummyHash;
}

let warnedMissingAuthSecret = false;

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase();
}

export function validateUsername(username: string): string | null {
  if (username.length < 3 || username.length > 20) {
    return 'Username must be 3 to 20 characters.';
  }
  if (!/^[a-z0-9_]+$/.test(username)) {
    return 'Username can only use letters, numbers, and underscores.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Password must be at most ${MAX_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

export function hashPassword(password: string): string {
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new Error('Password exceeds maximum allowed length.');
  }
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, SCRYPT_KEY_LENGTH, SCRYPT_PARAMS).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (password.length === 0 || password.length > MAX_PASSWORD_LENGTH) {
    return false;
  }
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex || salt.length < 16 || salt.length > 64) return false;
  if (!/^[0-9a-f]+$/i.test(keyHex) || keyHex.length !== SCRYPT_KEY_LENGTH * 2) {
    return false;
  }
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = scryptSync(password, salt, SCRYPT_KEY_LENGTH, SCRYPT_PARAMS);
    if (derived.length !== keyBuf.length) return false;
    return timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

/**
 * Constant-time password check that still performs scrypt derivation when
 * `stored` is null/empty to prevent timing-based account enumeration.
 */
export function verifyPasswordConstantTime(
  password: string,
  stored: string | null | undefined,
): boolean {
  if (!stored) {
    verifyPassword(password.slice(0, MAX_PASSWORD_LENGTH) || 'x', getDummyPasswordHash());
    return false;
  }
  return verifyPassword(password, stored);
}

export function generateInviteCode(): string {
  return randomBytes(8).toString('base64url').slice(0, 10);
}

export function generateSessionId(): string {
  return randomBytes(24).toString('base64url');
}

function getLegacyDbDerivedSecret(): string | null {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (!dbUrl) return null;
  return createHmac('sha256', 'concoct-session-key-v1').update(dbUrl).digest('hex');
}

export function getSessionSecret(): string {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const explicit = process.env.AUTH_SECRET?.trim();
  if (explicit && explicit.length >= 32) {
    return explicit;
  }
  if (explicit && explicit.length >= 16) {
    if (isProd && !warnedMissingAuthSecret) {
      warnedMissingAuthSecret = true;
      console.warn('[security] AUTH_SECRET is shorter than 32 characters; rotate to a 32+ byte random secret.');
    }
    return explicit;
  }

  const dbSecret = getLegacyDbDerivedSecret();
  if (dbSecret) {
    if (isProd && !warnedMissingAuthSecret) {
      warnedMissingAuthSecret = true;
      console.warn('[security] AUTH_SECRET is not configured; set a 32+ byte random AUTH_SECRET environment variable.');
    }
    return dbSecret;
  }

  if (isProd) {
    throw new Error('AUTH_SECRET must be configured in production.');
  }
  return createHmac('sha256', 'concoct-session-key-v1')
    .update('concoct-local-dev-secret')
    .digest('hex');
}

/**
 * Returns the primary signing secret plus optional previous/legacy secrets
 * for zero-downtime key rotation and seamless session migration.
 */
export function getVerificationSecrets(): string[] {
  const primary = getSessionSecret();
  const secrets = [primary];

  const previous = process.env.AUTH_SECRET_PREVIOUS?.trim();
  if (previous && previous.length >= 16 && !secrets.includes(previous)) {
    secrets.push(previous);
  }

  if (process.env.DISABLE_LEGACY_SESSION_UPGRADE !== '1') {
    const legacyDbSecret = getLegacyDbDerivedSecret();
    if (legacyDbSecret && !secrets.includes(legacyDbSecret)) {
      secrets.push(legacyDbSecret);
    }
  }

  return secrets;
}

export interface SessionTokenPayload {
  uid: string;
  sid?: string;
}

export function signSessionToken(
  userId: string,
  secret: string,
  ttlSeconds: number = SESSION_TTL_SECONDS,
  sessionId?: string,
): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const body: Record<string, unknown> = {
    uid: userId,
    iat: nowSec,
    exp: nowSec + ttlSeconds,
  };
  if (sessionId) {
    body.sid = sessionId;
  }
  const payload = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
): SessionTokenPayload | null {
  if (!token || token.length > 2048) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expectedSig = createHmac('sha256', secret).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: unknown;
      exp?: unknown;
      sid?: unknown;
    };
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.uid !== 'string' ||
      parsed.uid.length === 0 ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp)
    ) {
      return null;
    }
    if (parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (parsed.sid !== undefined) {
      if (typeof parsed.sid !== 'string' || parsed.sid.length < 16 || parsed.sid.length > 128) {
        return null;
      }
      return { uid: parsed.uid, sid: parsed.sid };
    }
    return { uid: parsed.uid };
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = Object.create(null) as Record<string, string>;
  if (!cookieHeader || cookieHeader.length > 16384) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key || key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      // Skip malformed percent-encoded cookie values safely instead of throwing URIError
      continue;
    }
  }
  return out;
}

export function verifySessionTokenWithSecrets(
  token: string,
  secrets: string[],
): { payload: SessionTokenPayload; usedFallbackSecret: boolean } | null {
  for (let i = 0; i < secrets.length; i += 1) {
    const payload = verifySessionToken(token, secrets[i]);
    if (payload) {
      return { payload, usedFallbackSecret: i > 0 };
    }
  }
  return null;
}

export function buildSessionCookie(
  token: string,
  isProd: boolean,
  maxAgeSeconds: number = SESSION_TTL_SECONDS,
): string {
  const safeMaxAge = Math.max(60, Math.floor(maxAgeSeconds));
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${safeMaxAge}`,
  ];
  if (isProd) attrs.push('Secure');
  return attrs.join('; ');
}

export function buildClearSessionCookie(isProd: boolean): string {
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isProd) attrs.push('Secure');
  return attrs.join('; ');
}

export function getSessionFromCookie(
  cookieHeader: string | undefined,
): SessionTokenPayload | null {
  const cookies = parseCookies(cookieHeader);
  const raw = cookies[SESSION_COOKIE_NAME];
  if (!raw) return null;
  return verifySessionTokenWithSecrets(raw, getVerificationSecrets())?.payload ?? null;
}

export function getSessionUserId(cookieHeader: string | undefined): string | null {
  return getSessionFromCookie(cookieHeader)?.uid ?? null;
}

/**
 * Computes whether a sliding session should extend its expiry and the new
 * expiry timestamp (bounded by the 1-year absolute session cap).
 */
export function computeSlidingSessionRefresh(
  createdAtMs: number,
  expiresAtMs: number,
  nowMs: number = Date.now(),
  forceRotate: boolean = false,
): { shouldRefresh: boolean; nextExpiresAtMs: number; ttlSeconds: number } {
  const absoluteCapMs = createdAtMs + SESSION_ABSOLUTE_TTL_SECONDS * 1000;
  const targetExpiryMs = Math.min(nowMs + SESSION_TTL_SECONDS * 1000, absoluteCapMs);
  const gainMs = targetExpiryMs - expiresAtMs;
  const shouldRefresh =
    forceRotate || gainMs >= SESSION_REFRESH_INTERVAL_SECONDS * 1000;
  const finalExpiryMs = shouldRefresh ? targetExpiryMs : expiresAtMs;
  const ttlSeconds = Math.max(60, Math.floor((finalExpiryMs - nowMs) / 1000));
  return {
    shouldRefresh,
    nextExpiresAtMs: finalExpiryMs,
    ttlSeconds,
  };
}

/**
 * Creates a server-backed revocable session row and returns the session ID and signed cookie token.
 */
export async function createDbSession(
  sql: SqlClient,
  userId: string,
): Promise<string> {
  const { token } = await createDbSessionRecord(sql, userId);
  return token;
}

async function createDbSessionRecord(
  sql: SqlClient,
  userId: string,
): Promise<{ sid: string; token: string }> {
  const sid = generateSessionId();
  await sql`
    INSERT INTO sessions (id, user_id, expires_at)
    VALUES (
      ${sid},
      ${userId},
      NOW() + (${SESSION_TTL_SECONDS} * INTERVAL '1 second')
    )
  `;
  // Opportunistically clean expired sessions for this user
  void sql`DELETE FROM sessions WHERE user_id = ${userId} AND expires_at <= NOW()`.catch(() => {});
  return {
    sid,
    token: signSessionToken(userId, getSessionSecret(), SESSION_TTL_SECONDS, sid),
  };
}

export interface AuthenticatedSession {
  uid: string;
  sid: string;
  refreshedCookie?: {
    token: string;
    maxAgeSeconds: number;
  };
}

/**
 * Authenticates a request cookie against HMAC signature and the active
 * server-side `sessions` table:
 * - Extends active sessions with a 60-day sliding window (capped at 1 year)
 * - Seamlessly upgrades valid pre-migration stateless cookies into DB-backed sessions
 * - Re-signs cookies automatically when rotating AUTH_SECRET
 */
export async function authenticateSession(
  sql: SqlClient,
  cookieHeader: string | undefined,
): Promise<AuthenticatedSession | null> {
  const cookies = parseCookies(cookieHeader);
  const raw = cookies[SESSION_COOKIE_NAME];
  if (!raw) return null;

  const verifiedResult = verifySessionTokenWithSecrets(raw, getVerificationSecrets());
  if (!verifiedResult) return null;
  const { payload: verified, usedFallbackSecret } = verifiedResult;

  // Seamless upgrade path for valid pre-migration cookies without a DB sid
  if (!verified.sid) {
    if (process.env.DISABLE_LEGACY_SESSION_UPGRADE === '1') {
      return null;
    }
    const userRows = (await sql`
      SELECT id FROM users WHERE id = ${verified.uid} LIMIT 1
    `) as Array<{ id: string }>;
    if (!userRows[0]) {
      return null;
    }
    const upgraded = await createDbSessionRecord(sql, verified.uid);
    return {
      uid: verified.uid,
      sid: upgraded.sid,
      refreshedCookie: {
        token: upgraded.token,
        maxAgeSeconds: SESSION_TTL_SECONDS,
      },
    };
  }

  const rows = (await sql`
    SELECT
      id,
      user_id,
      EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms,
      EXTRACT(EPOCH FROM expires_at) * 1000 AS expires_at_ms
    FROM sessions
    WHERE id = ${verified.sid}
      AND user_id = ${verified.uid}
      AND expires_at > NOW()
      AND created_at + (${SESSION_ABSOLUTE_TTL_SECONDS} * INTERVAL '1 second') > NOW()
    LIMIT 1
  `) as Array<{
    id: string;
    user_id: string;
    created_at_ms: number | string;
    expires_at_ms: number | string;
  }>;

  const row = rows[0];
  if (!row) {
    return null;
  }

  const createdAtMs = Number(row.created_at_ms);
  const expiresAtMs = Number(row.expires_at_ms);
  const nowMs = Date.now();
  const refresh = computeSlidingSessionRefresh(
    createdAtMs,
    expiresAtMs,
    nowMs,
    usedFallbackSecret,
  );

  if (refresh.shouldRefresh) {
    const nextExpSec = Math.floor(refresh.nextExpiresAtMs / 1000);
    await sql`
      UPDATE sessions
      SET expires_at = TO_TIMESTAMP(${nextExpSec})
      WHERE id = ${row.id}
    `;
    const refreshedToken = signSessionToken(
      row.user_id,
      getSessionSecret(),
      refresh.ttlSeconds,
      row.id,
    );
    return {
      uid: row.user_id,
      sid: row.id,
      refreshedCookie: {
        token: refreshedToken,
        maxAgeSeconds: refresh.ttlSeconds,
      },
    };
  }

  return { uid: row.user_id, sid: row.id };
}

export async function revokeDbSession(sql: SqlClient, sid: string): Promise<void> {
  await sql`DELETE FROM sessions WHERE id = ${sid}`;
}

export async function revokeAllUserSessions(sql: SqlClient, userId: string): Promise<void> {
  await sql`DELETE FROM sessions WHERE user_id = ${userId}`;
}

export interface VerifiedGoogleProfile {
  sub: string;
  email: string;
  name: string;
}

export async function verifyGoogleIdToken(
  credential: string,
  expectedClientId: string,
): Promise<VerifiedGoogleProfile | null> {
  if (
    !credential ||
    credential.length > MAX_GOOGLE_TOKEN_LENGTH ||
    !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(credential)
  ) {
    return null;
  }

  let res: Response;
  try {
    res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      },
    );
  } catch {
    return null;
  }
  if (!res.ok) return null;

  const data = (await res.json()) as {
    aud?: unknown;
    iss?: unknown;
    exp?: unknown;
    sub?: unknown;
    email?: unknown;
    email_verified?: unknown;
    name?: unknown;
  };

  if (data.aud !== expectedClientId) {
    return null;
  }
  if (typeof data.iss !== 'string' || !GOOGLE_ISSUERS.has(data.iss)) {
    return null;
  }
  const expSec = Number(data.exp);
  if (!Number.isFinite(expSec) || expSec <= Math.floor(Date.now() / 1000)) {
    return null;
  }
  if (data.email_verified !== true && data.email_verified !== 'true') {
    return null;
  }
  if (
    typeof data.sub !== 'string' ||
    data.sub.length === 0 ||
    data.sub.length > 255 ||
    typeof data.email !== 'string' ||
    data.email.length === 0 ||
    data.email.length > 320
  ) {
    return null;
  }

  const rawName = typeof data.name === 'string' ? data.name : '';
  const fallbackName = data.email.split('@')[0] || 'Alchemist';
  const cleanName = sanitizeDisplayName(rawName) || sanitizeDisplayName(fallbackName) || 'Alchemist';

  return {
    sub: data.sub,
    email: data.email.toLowerCase(),
    name: cleanName,
  };
}

export function deriveBaseUsernameFromGoogle(name: string, email: string): string {
  const source = name || email.split('@')[0] || 'player';
  const cleaned = source.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 14);
  return cleaned.length >= 3 ? cleaned : `player_${cleaned || 'lab'}`;
}
