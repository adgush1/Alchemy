import { randomUUID } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDbConfigured } from '../server/db.js';
import {
  buildClearSessionCookie,
  buildSessionCookie,
  deriveBaseUsernameFromGoogle,
  generateInviteCode,
  getSessionSecret,
  getSessionUserId,
  hashPassword,
  normalizeUsername,
  signSessionToken,
  validateUsername,
  verifyGoogleIdToken,
  verifyPassword,
} from '../server/auth.js';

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

function getAction(req: VercelRequest): string {
  const q = req.query.action;
  if (typeof q === 'string' && q) return q;
  if (req.body && typeof req.body === 'object' && typeof req.body.action === 'string') {
    return req.body.action;
  }
  return '';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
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
      error: 'Database is not connected yet. Connect Neon Postgres in Vercel Storage to enable accounts.',
    });
  }

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const uid = getSessionUserId(req.headers.cookie);
      if (!uid) {
        return res.status(200).json({ configured: true, googleClientId, user: null });
      }
      const rows = (await sql`
        SELECT id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
        FROM users
        WHERE id = ${uid}
        LIMIT 1
      `) as UserRow[];
      const user = rows[0] ? toClientUser(rows[0]) : null;
      return res.status(200).json({ configured: true, googleClientId, user });
    }

    if (req.method === 'POST') {
      const action = getAction(req);
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;

      if (action === 'logout') {
        res.setHeader('Set-Cookie', buildClearSessionCookie(isProd));
        return res.status(200).json({ ok: true });
      }

      if (action === 'register') {
        const username = normalizeUsername(String(body.username ?? ''));
        const password = String(body.password ?? '');
        const rawDisplay = String(body.displayName ?? '').trim();
        const displayName = (rawDisplay || username).slice(0, 32);

        const usernameErr = validateUsername(username);
        if (usernameErr) {
          return res.status(400).json({ error: usernameErr });
        }
        if (password.length < 6) {
          return res.status(400).json({ error: 'Password must be at least 6 characters.' });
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

        const inserted = (await sql`
          INSERT INTO users (id, username, display_name, password_hash, invite_code)
          VALUES (${id}, ${username}, ${displayName}, ${passwordHash}, ${inviteCode})
          RETURNING id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
        `) as UserRow[];

        const token = signSessionToken(id, getSessionSecret());
        res.setHeader('Set-Cookie', buildSessionCookie(token, isProd));
        return res.status(201).json({ user: toClientUser(inserted[0]) });
      }

      if (action === 'login') {
        const username = normalizeUsername(String(body.username ?? ''));
        const password = String(body.password ?? '');
        if (!username || !password) {
          return res.status(400).json({ error: 'Enter both your username and password.' });
        }

        const rows = (await sql`
          SELECT id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
          FROM users
          WHERE username = ${username} OR email = ${username}
          LIMIT 1
        `) as UserRow[];
        const userRow = rows[0];
        if (!userRow || !userRow.password_hash || !verifyPassword(password, userRow.password_hash)) {
          return res.status(401).json({ error: 'Invalid username or password.' });
        }

        const token = signSessionToken(userRow.id, getSessionSecret());
        res.setHeader('Set-Cookie', buildSessionCookie(token, isProd));
        return res.status(200).json({ user: toClientUser(userRow) });
      }

      if (action === 'google') {
        if (!googleClientId) {
          return res.status(503).json({
            error: 'Google Sign-In is not configured yet (missing GOOGLE_CLIENT_ID).',
          });
        }
        const credential = String(body.credential ?? '');
        if (!credential) {
          return res.status(400).json({ error: 'Missing Google credential.' });
        }
        const profile = await verifyGoogleIdToken(credential, googleClientId);
        if (!profile) {
          return res.status(401).json({ error: 'Could not verify Google sign-in.' });
        }

        let rows = (await sql`
          SELECT id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
          FROM users
          WHERE google_sub = ${profile.sub} OR email = ${profile.email}
          LIMIT 1
        `) as UserRow[];

        let userRow = rows[0];
        if (userRow) {
          if (!userRow.google_sub) {
            const updated = (await sql`
              UPDATE users
              SET google_sub = ${profile.sub}, email = ${profile.email}
              WHERE id = ${userRow.id}
              RETURNING id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
            `) as UserRow[];
            userRow = updated[0];
          }
        } else {
          const base = deriveBaseUsernameFromGoogle(profile.name, profile.email);
          let candidate = base;
          for (let attempt = 0; attempt < 8; attempt += 1) {
            const taken = (await sql`
              SELECT id FROM users WHERE username = ${candidate} LIMIT 1
            `) as Array<{ id: string }>;
            if (taken.length === 0) break;
            candidate = `${base.slice(0, 15)}${Math.floor(100 + Math.random() * 900)}`;
          }
          const id = randomUUID();
          const inviteCode = generateInviteCode();
          rows = (await sql`
            INSERT INTO users (id, username, display_name, email, google_sub, invite_code)
            VALUES (${id}, ${candidate}, ${profile.name.slice(0, 32)}, ${profile.email}, ${profile.sub}, ${inviteCode})
            RETURNING id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
          `) as UserRow[];
          userRow = rows[0];
        }

        const token = signSessionToken(userRow.id, getSessionSecret());
        res.setHeader('Set-Cookie', buildSessionCookie(token, isProd));
        return res.status(200).json({ user: toClientUser(userRow) });
      }

      return res.status(400).json({ error: 'Unknown auth action.' });
    }

    if (req.method === 'PATCH') {
      const uid = getSessionUserId(req.headers.cookie);
      if (!uid) {
        return res.status(401).json({ error: 'Sign in required.' });
      }
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;

      const currentRows = (await sql`
        SELECT id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
        FROM users
        WHERE id = ${uid}
        LIMIT 1
      `) as UserRow[];
      const current = currentRows[0];
      if (!current) {
        return res.status(401).json({ error: 'Account not found.' });
      }

      let nextUsername = current.username;
      if (typeof body.username === 'string') {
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

      const nextDisplayName =
        typeof body.displayName === 'string' && body.displayName.trim().length > 0
          ? body.displayName.trim().slice(0, 32)
          : current.display_name;

      const nextShareAnswers =
        typeof body.shareAnswers === 'boolean' ? body.shareAnswers : current.share_answers;

      const updated = (await sql`
        UPDATE users
        SET username = ${nextUsername},
            display_name = ${nextDisplayName},
            share_answers = ${nextShareAnswers}
        WHERE id = ${uid}
        RETURNING id, username, display_name, email, google_sub, password_hash, invite_code, share_answers, current_streak, best_streak
      `) as UserRow[];

      return res.status(200).json({ user: toClientUser(updated[0]) });
    }

    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('[/api/auth] error:', err);
    return res.status(500).json({ error: 'Authentication service error.' });
  }
}
