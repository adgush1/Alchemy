import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDbConfigured } from '../server/db.js';
import {
  authenticateSession,
  buildClearSessionCookie,
  buildSessionCookie,
  createDbSession,
  deriveBaseUsernameFromGoogle,
  generateInviteCode,
  getSessionFromCookie,
  getSessionSecret,
  hashPassword,
  MAX_PASSWORD_LENGTH,
  normalizeUsername,
  parseCookies,
  revokeAllUserSessions,
  revokeDbSession,
  SESSION_COOKIE_NAME,
  validatePassword,
  validateUsername,
  verifyGoogleIdToken,
  verifyPasswordConstantTime,
} from '../server/auth.js';
import { enforceRateLimit } from '../server/rateLimit.js';
import {
  applyApiSecurityHeaders,
  getClientIpHash,
  getJsonObjectBody,
  getPgErrorCode,
  sanitizeDisplayName,
  verifyMutatingRequest,
} from '../server/security.js';

interface UserRow {
  id: string;
  username: string;
  display_name: string;
  email: string | null;
  google_sub: string | null;
  password_hash: string | null;
  invite_code: string;
  share_answers: boolean;
  current_streak: number;
  best_streak: number;
}

function toClientUser(row: UserRow) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    email: row.email,
    hasGoogle: Boolean(row.google_sub),
    inviteCode: row.invite_code,
    shareAnswers: row.share_answers,
    currentStreak: row.current_streak,
    bestStreak: row.best_streak,
  };
}

function getAction(req: VercelRequest, body?: Record<string, unknown> | null): string {
  const q = req.query.action;
  if (typeof q === 'string' && q) return q;
  if (body && typeof body.action === 'string') {
    return body.action;
  }
  return '';
}

function randomFourDigits(): number {
  return 1000 + (randomBytes(2).readUInt16BE(0) % 9000);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyApiSecurityHeaders(res);

  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || null;

  if (!isDbConfigured()) {
    if (req.method === 'GET') {
      return res.status(200).json({
        configured: false,
        googleClientId,
        user: null,
      });
    }
    return res.status(503).json({
      error: 'Accounts are temporarily unavailable.',
    });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const secret = getSessionSecret();
    const ipHash = getClientIpHash(req, secret);

    if (req.method === 'GET') {
      const hasSessionCookie = Boolean(parseCookies(req.headers.cookie)[SESSION_COOKIE_NAME]);
      const session = await authenticateSession(sql, req.headers.cookie);
      if (!session) {
        if (hasSessionCookie) {
          res.setHeader('Set-Cookie', buildClearSessionCookie(isProd));
        }
        return res.status(200).json({ configured: true, googleClientId, user: null });
      }

      const rows = (await sql`
        SELECT id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
        FROM users
        WHERE id = ${session.uid}
        LIMIT 1
      `) as UserRow[];
      const user = rows[0] ? toClientUser(rows[0]) : null;
      if (!user) {
        res.setHeader('Set-Cookie', buildClearSessionCookie(isProd));
      } else if (session.refreshedCookie) {
        res.setHeader(
          'Set-Cookie',
          buildSessionCookie(
            session.refreshedCookie.token,
            isProd,
            session.refreshedCookie.maxAgeSeconds,
          ),
        );
      }
      return res.status(200).json({ configured: true, googleClientId, user });
    }

    if (req.method === 'POST') {
      if (!verifyMutatingRequest(req, res, isProd)) {
        return;
      }
      const body = getJsonObjectBody(req);
      if (!body) {
        return res.status(400).json({ error: 'Invalid request body.' });
      }
      const action = getAction(req, body);

      if (action === 'logout') {
        const cookieSession = getSessionFromCookie(req.headers.cookie);
        if (cookieSession?.sid) {
          await revokeDbSession(sql, cookieSession.sid);
        }
        res.setHeader('Set-Cookie', buildClearSessionCookie(isProd));
        return res.status(200).json({ ok: true });
      }

      if (action === 'logout-all') {
        const session = await authenticateSession(sql, req.headers.cookie);
        if (session) {
          await revokeAllUserSessions(sql, session.uid);
        }
        res.setHeader('Set-Cookie', buildClearSessionCookie(isProd));
        return res.status(200).json({ ok: true });
      }

      if (action === 'register') {
        if (
          !(await enforceRateLimit(
            sql,
            res,
            `auth:reg:${ipHash}`,
            5,
            3600,
            'Too many accounts created from this network. Please try again later.',
          ))
        ) {
          return;
        }

        if (typeof body.username !== 'string' || typeof body.password !== 'string') {
          return res.status(400).json({ error: 'Enter a valid username and password.' });
        }

        const username = normalizeUsername(body.username);
        const password = body.password;
        const rawDisplay = typeof body.displayName === 'string' ? body.displayName : '';
        const displayName = sanitizeDisplayName(rawDisplay) || username;

        const usernameErr = validateUsername(username);
        if (usernameErr) {
          return res.status(400).json({ error: usernameErr });
        }
        const passwordErr = validatePassword(password);
        if (passwordErr) {
          return res.status(400).json({ error: passwordErr });
        }

        const existing = (await sql`
          SELECT id FROM users WHERE username = ${username} LIMIT 1
        `) as Array<{ id: string }>;
        if (existing.length > 0) {
          return res.status(409).json({ error: 'That username is already taken.' });
        }

        const id = randomUUID();
        const passwordHash = hashPassword(password);
        const inviteCode = generateInviteCode();

        let inserted: UserRow[];
        try {
          inserted = (await sql`
            INSERT INTO users (id, username, display_name, password_hash, invite_code)
            VALUES (${id}, ${username}, ${displayName}, ${passwordHash}, ${inviteCode})
            RETURNING id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
          `) as UserRow[];
        } catch (err) {
          if (getPgErrorCode(err) === '23505') {
            return res.status(409).json({ error: 'That username is already taken.' });
          }
          throw err;
        }

        const token = await createDbSession(sql, id);
        res.setHeader('Set-Cookie', buildSessionCookie(token, isProd));
        return res.status(201).json({ user: toClientUser(inserted[0]) });
      }

      if (action === 'login') {
        if (
          !(await enforceRateLimit(
            sql,
            res,
            `auth:login:ip:${ipHash}`,
            15,
            900,
            'Too many sign-in attempts. Please wait 15 minutes and try again.',
          ))
        ) {
          return;
        }

        if (typeof body.username !== 'string' || typeof body.password !== 'string') {
          return res.status(400).json({ error: 'Enter both your username and password.' });
        }

        const username = normalizeUsername(body.username);
        const password = body.password;
        if (!username || !password || username.length > 320 || password.length > MAX_PASSWORD_LENGTH) {
          return res.status(400).json({ error: 'Enter both your username and password.' });
        }

        const acctHash = createHmac('sha256', secret)
          .update(`acct:${username}`)
          .digest('base64url')
          .slice(0, 24);
        if (
          !(await enforceRateLimit(
            sql,
            res,
            `auth:login:acct:${acctHash}`,
            8,
            900,
            'Too many sign-in attempts for this account. Please wait 15 minutes.',
          ))
        ) {
          return;
        }

        const rows = (await sql`
          SELECT id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
          FROM users
          WHERE username = ${username} OR email = ${username}
          LIMIT 1
        `) as UserRow[];
        const userRow = rows[0];
        const valid = verifyPasswordConstantTime(password, userRow?.password_hash);
        if (!userRow || !valid) {
          return res.status(401).json({ error: 'Invalid username or password.' });
        }

        const token = await createDbSession(sql, userRow.id);
        res.setHeader('Set-Cookie', buildSessionCookie(token, isProd));
        return res.status(200).json({ user: toClientUser(userRow) });
      }

      if (action === 'google') {
        if (
          !(await enforceRateLimit(
            sql,
            res,
            `auth:google:${ipHash}`,
            15,
            900,
            'Too many sign-in attempts. Please wait a few minutes and try again.',
          ))
        ) {
          return;
        }

        if (!googleClientId) {
          return res.status(503).json({
            error: 'Google Sign-In is not available.',
          });
        }
        if (typeof body.credential !== 'string' || !body.credential) {
          return res.status(400).json({ error: 'Missing Google credential.' });
        }
        const profile = await verifyGoogleIdToken(body.credential, googleClientId);
        if (!profile) {
          return res.status(401).json({ error: 'Could not verify Google sign-in.' });
        }

        // Look up by immutable Google subject first
        let rows = (await sql`
          SELECT id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
          FROM users
          WHERE google_sub = ${profile.sub}
          LIMIT 1
        `) as UserRow[];
        let userRow = rows[0];

        if (!userRow) {
          const byEmail = (await sql`
            SELECT id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
            FROM users
            WHERE email = ${profile.email}
            LIMIT 1
          `) as UserRow[];
          const emailMatch = byEmail[0];
          if (emailMatch) {
            if (emailMatch.password_hash) {
              // Do not silently bind OAuth onto an existing password-authenticated account
              return res.status(409).json({
                error: 'An account with this email already exists. Please sign in with your username and password.',
              });
            }
            const updated = (await sql`
              UPDATE users
              SET google_sub = ${profile.sub}, email = ${profile.email}
              WHERE id = ${emailMatch.id}
              RETURNING id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
            `) as UserRow[];
            userRow = updated[0];
          }
        }

        if (!userRow) {
          const base = deriveBaseUsernameFromGoogle(profile.name, profile.email);
          const id = randomUUID();
          const inviteCode = generateInviteCode();

          for (let attempt = 0; attempt < 10; attempt += 1) {
            const candidate =
              attempt === 0
                ? base
                : `${base.slice(0, 15)}${randomFourDigits()}`;
            try {
              const inserted = (await sql`
                INSERT INTO users (id, username, display_name, email, google_sub, invite_code)
                VALUES (${id}, ${candidate}, ${profile.name}, ${profile.email}, ${profile.sub}, ${inviteCode})
                RETURNING id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
              `) as UserRow[];
              userRow = inserted[0];
              break;
            } catch (err) {
              if (getPgErrorCode(err) === '23505') {
                continue;
              }
              throw err;
            }
          }

          if (!userRow) {
            return res.status(500).json({ error: 'Could not create account. Please try again.' });
          }
        }

        const token = await createDbSession(sql, userRow.id);
        res.setHeader('Set-Cookie', buildSessionCookie(token, isProd));
        return res.status(200).json({ user: toClientUser(userRow) });
      }

      return res.status(400).json({ error: 'Unknown auth action.' });
    }

    if (req.method === 'PATCH') {
      if (!verifyMutatingRequest(req, res, isProd)) {
        return;
      }
      const session = await authenticateSession(sql, req.headers.cookie);
      if (!session) {
        return res.status(401).json({ error: 'Sign in required.' });
      }
      if (session.refreshedCookie) {
        res.setHeader(
          'Set-Cookie',
          buildSessionCookie(
            session.refreshedCookie.token,
            isProd,
            session.refreshedCookie.maxAgeSeconds,
          ),
        );
      }
      const uid = session.uid;

      if (
        !(await enforceRateLimit(
          sql,
          res,
          `auth:patch:${uid}`,
          15,
          600,
          'Too many profile updates. Please wait a few minutes.',
        ))
      ) {
        return;
      }

      const body = getJsonObjectBody(req);
      if (!body) {
        return res.status(400).json({ error: 'Invalid request body.' });
      }

      const currentRows = (await sql`
        SELECT id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
        FROM users
        WHERE id = ${uid}
        LIMIT 1
      `) as UserRow[];
      const current = currentRows[0];
      if (!current) {
        res.setHeader('Set-Cookie', buildClearSessionCookie(isProd));
        return res.status(401).json({ error: 'Account not found.' });
      }

      let nextUsername = current.username;
      if (body.username !== undefined) {
        if (typeof body.username !== 'string') {
          return res.status(400).json({ error: 'Invalid username.' });
        }
        const normalized = normalizeUsername(body.username);
        const err = validateUsername(normalized);
        if (err) return res.status(400).json({ error: err });
        if (normalized !== current.username) {
          const taken = (await sql`
            SELECT id FROM users WHERE username = ${normalized} AND id <> ${uid} LIMIT 1
          `) as Array<{ id: string }>;
          if (taken.length > 0) {
            return res.status(409).json({ error: 'That username is already taken.' });
          }
          nextUsername = normalized;
        }
      }

      let nextDisplayName = current.display_name;
      if (body.displayName !== undefined) {
        if (typeof body.displayName !== 'string') {
          return res.status(400).json({ error: 'Invalid display name.' });
        }
        const cleaned = sanitizeDisplayName(body.displayName);
        if (cleaned.length > 0) {
          nextDisplayName = cleaned;
        }
      }

      const nextShareAnswers =
        typeof body.shareAnswers === 'boolean' ? body.shareAnswers : current.share_answers;

      let updated: UserRow[];
      try {
        updated = (await sql`
          UPDATE users
          SET username = ${nextUsername},
              display_name = ${nextDisplayName},
              share_answers = ${nextShareAnswers}
          WHERE id = ${uid}
          RETURNING id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
        `) as UserRow[];
      } catch (err) {
        if (getPgErrorCode(err) === '23505') {
          return res.status(409).json({ error: 'That username is already taken.' });
        }
        throw err;
      }

      return res.status(200).json({ user: toClientUser(updated[0]) });
    }

    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('[/api/auth] error:', err);
    return res.status(500).json({ error: 'Authentication service error.' });
  }
}
