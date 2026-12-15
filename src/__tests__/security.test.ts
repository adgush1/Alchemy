import { describe, expect, it } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  computeSlidingSessionRefresh,
  hashPassword,
  MAX_PASSWORD_LENGTH,
  parseCookies,
  SESSION_ABSOLUTE_TTL_SECONDS,
  SESSION_TTL_SECONDS,
  signSessionToken,
  validatePassword,
  verifyPassword,
  verifyPasswordConstantTime,
  verifySessionToken,
  verifySessionTokenWithSecrets,
} from '../../server/auth';
import {
  isDateKeyWithinDailyWindow,
  isValidDateKey,
  isValidInviteCode,
  isValidUuid,
  sanitizeDisplayName,
  verifyMutatingRequest,
} from '../../server/security';
import {
  computeStreaksFromDateKeys,
  verifyAndScoreDailySubmission,
} from '../../api/scores';
import { getDailyEdition } from '../data/puzzles';

function makeMockRes() {
  let statusCode = 200;
  let body: unknown = null;
  const headers: Record<string, string> = {};
  const res = {
    setHeader(key: string, val: string) {
      headers[key.toLowerCase()] = val;
      return res;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: unknown) {
      body = payload;
      return res;
    },
  } as unknown as VercelResponse;
  return {
    res,
    getStatus: () => statusCode,
    getBody: () => body,
    headers,
  };
}

function makeMockReq(overrides: Partial<VercelRequest> = {}): VercelRequest {
  return {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-concoct-request': '1',
      'sec-fetch-site': 'same-origin',
      host: 'concoctle.org',
      origin: 'https://concoctle.org',
    },
    body: { ok: true },
    ...overrides,
  } as unknown as VercelRequest;
}

describe('server/security CSRF & request validation', () => {
  it('accepts valid same-origin JSON requests with custom anti-CSRF header', () => {
    const req = makeMockReq();
    const { res } = makeMockRes();
    expect(verifyMutatingRequest(req, res, true)).toBe(true);
  });

  it('rejects non-JSON Content-Type (blocks HTML form CSRF)', () => {
    const req = makeMockReq({
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        'x-concoct-request': '1',
        host: 'concoctle.org',
        origin: 'https://concoctle.org',
      },
    });
    const mock = makeMockRes();
    expect(verifyMutatingRequest(req, mock.res, true)).toBe(false);
    expect(mock.getStatus()).toBe(415);
  });

  it('rejects requests missing the custom X-Concoct-Request header', () => {
    const req = makeMockReq({
      headers: {
        'content-type': 'application/json',
        host: 'concoctle.org',
        origin: 'https://concoctle.org',
      },
    });
    const mock = makeMockRes();
    expect(verifyMutatingRequest(req, mock.res, true)).toBe(false);
    expect(mock.getStatus()).toBe(403);
  });

  it('rejects cross-site Sec-Fetch-Site headers', () => {
    const req = makeMockReq({
      headers: {
        'content-type': 'application/json',
        'x-concoct-request': '1',
        'sec-fetch-site': 'cross-site',
        host: 'concoctle.org',
        origin: 'https://concoctle.org',
      },
    });
    const mock = makeMockRes();
    expect(verifyMutatingRequest(req, mock.res, true)).toBe(false);
    expect(mock.getStatus()).toBe(403);
  });

  it('rejects mismatched Origin headers', () => {
    const req = makeMockReq({
      headers: {
        'content-type': 'application/json',
        'x-concoct-request': '1',
        'sec-fetch-site': 'same-origin',
        host: 'concoctle.org',
        origin: 'https://evil.example.com',
      },
    });
    const mock = makeMockRes();
    expect(verifyMutatingRequest(req, mock.res, true)).toBe(false);
    expect(mock.getStatus()).toBe(403);
  });

  it('rejects insecure HTTP origin in production for non-localhost hosts', () => {
    const req = makeMockReq({
      headers: {
        'content-type': 'application/json',
        'x-concoct-request': '1',
        host: 'concoctle.org',
        origin: 'http://concoctle.org',
      },
    });
    const mock = makeMockRes();
    expect(verifyMutatingRequest(req, mock.res, true)).toBe(false);
    expect(mock.getStatus()).toBe(403);
  });

  it('rejects oversized payloads (>32 KB)', () => {
    const req = makeMockReq({
      headers: {
        'content-type': 'application/json',
        'x-concoct-request': '1',
        'content-length': '65536',
        host: 'concoctle.org',
        origin: 'https://concoctle.org',
      },
    });
    const mock = makeMockRes();
    expect(verifyMutatingRequest(req, mock.res, true)).toBe(false);
    expect(mock.getStatus()).toBe(413);
  });
});

describe('server/auth hardening', () => {
  it('enforces password min/max length bounds', () => {
    expect(validatePassword('short7')).not.toBeNull();
    expect(validatePassword('validPass1')).toBeNull();
    expect(validatePassword('a'.repeat(MAX_PASSWORD_LENGTH + 1))).not.toBeNull();
    expect(verifyPassword('a'.repeat(MAX_PASSWORD_LENGTH + 1), hashPassword('validPass1'))).toBe(false);
  });

  it('runs constant-time password verification safely when stored hash is null', () => {
    expect(verifyPasswordConstantTime('any-password', null)).toBe(false);
    const hash = hashPassword('correct-horse-battery');
    expect(verifyPasswordConstantTime('correct-horse-battery', hash)).toBe(true);
    expect(verifyPasswordConstantTime('wrong-horse', hash)).toBe(false);
  });

  it('safely parses malformed percent-encoded cookies and blocks prototype pollution', () => {
    const parsed = parseCookies('bad=%E0%A4%A; __proto__=evil; constructor=evil; cc_session=abc.123');
    expect(parsed.cc_session).toBe('abc.123');
    expect(parsed.bad).toBeUndefined();
    expect(Object.getPrototypeOf(parsed)).toBeNull();
    expect(({} as Record<string, unknown>).evil).toBeUndefined();
  });

  it('preserves session ID (sid) inside signed session tokens for DB revocation', () => {
    const secret = 'test-secret-with-at-least-32-chars-0001';
    const sid = 'session_id_1234567890abcdef';
    const token = signSessionToken('user-1', secret, 3600, sid);
    expect(verifySessionToken(token, secret)).toEqual({ uid: 'user-1', sid });
  });

  it('supports zero-downtime key rotation via fallback secrets', () => {
    const oldSecret = 'old-secret-value-with-at-least-32-chars';
    const newSecret = 'new-secret-value-with-at-least-32-chars';
    const legacyToken = signSessionToken('user-99', oldSecret, 3600);
    const verified = verifySessionTokenWithSecrets(legacyToken, [newSecret, oldSecret]);
    expect(verified).toEqual({
      payload: { uid: 'user-99' },
      usedFallbackSecret: true,
    });
  });

  it('extends 60-day sliding sessions daily and enforces the 1-year absolute cap', () => {
    const dayMs = 86_400_000;
    const created = Date.UTC(2026, 0, 1);
    const initialExp = created + SESSION_TTL_SECONDS * 1000;

    // 12 hours later: should NOT refresh yet (throttled to 24h)
    const early = computeSlidingSessionRefresh(created, initialExp, created + dayMs / 2);
    expect(early.shouldRefresh).toBe(false);

    // 2 days later: SHOULD refresh forward to now + 60 days
    const afterTwoDays = computeSlidingSessionRefresh(created, initialExp, created + 2 * dayMs);
    expect(afterTwoDays.shouldRefresh).toBe(true);
    expect(afterTwoDays.nextExpiresAtMs).toBe(created + 2 * dayMs + SESSION_TTL_SECONDS * 1000);

    // Near 1-year absolute cap (day 350): extends only up to created + 365 days
    const nearCapNow = created + 350 * dayMs;
    const nearCapExp = created + 355 * dayMs;
    const capped = computeSlidingSessionRefresh(created, nearCapExp, nearCapNow);
    expect(capped.shouldRefresh).toBe(true);
    expect(capped.nextExpiresAtMs).toBe(created + SESSION_ABSOLUTE_TTL_SECONDS * 1000);
  });
});

describe('input sanitizers & date validators', () => {
  it('strips control chars and Unicode BiDi spoofing chars from display names', () => {
    expect(sanitizeDisplayName('  Alice\u202E\u0000\n  Smith  ')).toBe('Alice Smith');
    expect(sanitizeDisplayName('a'.repeat(60))).toHaveLength(32);
  });

  it('validates invite codes, UUIDs, and calendar date keys strictly', () => {
    expect(isValidInviteCode('AbC123_-90')).toBe(true);
    expect(isValidInviteCode('short')).toBe(false);
    expect(isValidInviteCode('bad code!')).toBe(false);

    expect(isValidUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isValidUuid('not-a-uuid')).toBe(false);

    expect(isValidDateKey('2026-12-14')).toBe(true);
    expect(isValidDateKey('2026-02-30')).toBe(false);
    expect(isValidDateKey('2026-13-01')).toBe(false);

    const fixedNow = new Date('2026-12-14T12:00:00Z');
    expect(isDateKeyWithinDailyWindow('2026-12-14', fixedNow)).toBe(true);
    expect(isDateKeyWithinDailyWindow('2026-12-13', fixedNow)).toBe(true);
    expect(isDateKeyWithinDailyWindow('2026-12-15', fixedNow)).toBe(true);
    expect(isDateKeyWithinDailyWindow('2026-12-10', fixedNow)).toBe(false);
    expect(isDateKeyWithinDailyWindow('2099-01-01', fixedNow)).toBe(false);
  });
});

describe('server-side score & streak integrity', () => {
  it('recomputes exact scores from roundGuesses and rejects tampered or malformed guesses', () => {
    const dateKey = '2026-12-14';
    const daily = getDailyEdition(dateKey);
    const perfectGuesses = daily.puzzles.map((p) =>
      p.ingredients.map((ing) => ing.percentage),
    );

    const verified = verifyAndScoreDailySubmission(dateKey, perfectGuesses);
    expect(verified).not.toBeNull();
    expect(verified?.editionNumber).toBe(daily.editionNumber);
    expect(verified?.totalScore).toBe(500);
    expect(verified?.roundScores).toEqual([100, 100, 100, 100, 100]);

    // Reject guesses not summing to 100
    const badSum = perfectGuesses.map((g, i) => (i === 0 ? g.map(() => 10) : g));
    expect(verifyAndScoreDailySubmission(dateKey, badSum)).toBeNull();

    // Reject non-integer or negative values
    const badNegative = perfectGuesses.map((g, i) =>
      i === 0 ? [-10, 110, ...g.slice(2).map(() => 0)] : g,
    );
    expect(verifyAndScoreDailySubmission(dateKey, badNegative)).toBeNull();

    // Reject arbitrary nested JSON / wrong length
    expect(verifyAndScoreDailySubmission(dateKey, [[100]])).toBeNull();
    expect(verifyAndScoreDailySubmission(dateKey, 'not-an-array')).toBeNull();
  });

  it('computes streaks strictly from recorded daily dateKeys', () => {
    expect(computeStreaksFromDateKeys([])).toEqual({ currentStreak: 0, bestStreak: 0 });
    expect(
      computeStreaksFromDateKeys([
        '2026-12-11',
        '2026-12-12',
        '2026-12-13',
        '2026-12-16',
        '2026-12-17',
      ]),
    ).toEqual({ currentStreak: 2, bestStreak: 3 });
  });
});
