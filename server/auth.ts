import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE_NAME = 'cc_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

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

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = scryptSync(password, salt, keyBuf.length);
    if (derived.length !== keyBuf.length) return false;
    return timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function generateInviteCode(): string {
  return randomBytes(8).toString('base64url').slice(0, 10);
}

export function getSessionSecret(): string {
  const explicit = process.env.AUTH_SECRET?.trim();
  if (explicit && explicit.length >= 16) return explicit;
  const dbUrl = process.env.DATABASE_URL?.trim() || 'concoct-local-dev-secret';
  return createHmac('sha256', 'concoct-session-key-v1').update(dbUrl).digest('hex');
}

export function signSessionToken(
  userId: string,
  secret: string,
  ttlSeconds: number = SESSION_TTL_SECONDS,
): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Math.floor(Date.now() / 1000) + ttlSeconds }),
    'utf8',
  ).toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
): { uid: string } | null {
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
    };
    if (typeof parsed.uid !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return { uid: parsed.uid };
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const out: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      out[key] = decodeURIComponent(val);
    }
  }
  return out;
}

export function buildSessionCookie(token: string, isProd: boolean): string {
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SECONDS}`,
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

export function getSessionUserId(cookieHeader: string | undefined): string | null {
  const cookies = parseCookies(cookieHeader);
  const raw = cookies[SESSION_COOKIE_NAME];
  if (!raw) return null;
  const verified = verifySessionToken(raw, getSessionSecret());
  return verified?.uid ?? null;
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
  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
  );
  if (!res.ok) return null;
  const data = (await res.json()) as {
    aud?: string;
    sub?: string;
    email?: string;
    email_verified?: string | boolean;
    name?: string;
  };
  if (data.aud !== expectedClientId || !data.sub || !data.email) {
    return null;
  }
  if (data.email_verified !== true && data.email_verified !== 'true') {
    return null;
  }
  return {
    sub: data.sub,
    email: data.email.toLowerCase(),
    name: (data.name || data.email.split('@')[0] || 'Alchemist').trim().slice(0, 40),
  };
}

export function deriveBaseUsernameFromGoogle(name: string, email: string): string {
  const source = name || email.split('@')[0] || 'player';
  const cleaned = source.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 14);
  return cleaned.length >= 3 ? cleaned : `player_${cleaned || 'lab'}`;
}
