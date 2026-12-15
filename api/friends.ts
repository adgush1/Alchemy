import { randomUUID } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDbConfigured } from '../server/db.js';
import {
  authenticateSession,
  buildSessionCookie,
  generateInviteCode,
  getSessionSecret,
  normalizeUsername,
  validateUsername,
} from '../server/auth.js';
import { enforceRateLimit } from '../server/rateLimit.js';
import {
  applyApiSecurityHeaders,
  getClientIpHash,
  getJsonObjectBody,
  getPgErrorCode,
  isValidInviteCode,
  isValidUuid,
  verifyMutatingRequest,
} from '../server/security.js';

const MAX_FRIENDS = 200;
const MAX_PENDING_OUTGOING = 50;

function getAction(req: VercelRequest, body?: Record<string, unknown> | null): string {
  const q = req.query.action;
  if (typeof q === 'string' && q) return q;
  if (body && typeof body.action === 'string') {
    return body.action;
  }
  return '';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyApiSecurityHeaders(res);

  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

  if (!isDbConfigured()) {
    return res.status(503).json({ error: 'Friends service is temporarily unavailable.' });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const secret = getSessionSecret();
    const ipHash = getClientIpHash(req, secret);

    // Public invite preview lookup: GET /api/friends?invite=<code>
    if (req.method === 'GET' && typeof req.query.invite === 'string' && req.query.invite.trim()) {
      if (
        !(await enforceRateLimit(
          sql,
          res,
          `friends:preview:${ipHash}`,
          20,
          600,
          'Too many invite lookups. Please try again later.',
        ))
      ) {
        return;
      }

      const code = req.query.invite.trim();
      if (!isValidInviteCode(code)) {
        return res.status(200).json({ inviter: null });
      }
      const rows = (await sql`
        SELECT username, display_name
        FROM users
        WHERE invite_code = ${code}
        LIMIT 1
      `) as Array<{ username: string; display_name: string }>;
      const inviter = rows[0]
        ? { username: rows[0].username, displayName: rows[0].display_name }
        : null;
      return res.status(200).json({ inviter });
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

    if (req.method === 'GET') {
      if (
        !(await enforceRateLimit(
          sql,
          res,
          `friends:get:${uid}`,
          60,
          300,
        ))
      ) {
        return;
      }

      const meRows = (await sql`
        SELECT invite_code, share_answers
        FROM users
        WHERE id = ${uid}
        LIMIT 1
      `) as Array<{ invite_code: string; share_answers: boolean }>;
      if (!meRows[0]) {
        return res.status(401).json({ error: 'Account not found.' });
      }

      const friendRows = (await sql`
        SELECT u.id, u.username, u.display_name, u.current_streak, u.best_streak
        FROM friendships f
        JOIN users u ON u.id = CASE
          WHEN f.requester_id = ${uid} THEN f.addressee_id
          ELSE f.requester_id
        END
        WHERE f.status = 'accepted'
          AND (f.requester_id = ${uid} OR f.addressee_id = ${uid})
        ORDER BY u.display_name ASC
      `) as Array<{
        id: string;
        username: string;
        display_name: string;
        current_streak: number;
        best_streak: number;
      }>;

      const incomingRows = (await sql`
        SELECT f.id AS request_id, u.id AS user_id, u.username, u.display_name
        FROM friendships f
        JOIN users u ON u.id = f.requester_id
        WHERE f.addressee_id = ${uid} AND f.status = 'pending'
        ORDER BY f.created_at DESC
      `) as Array<{
        request_id: string;
        user_id: string;
        username: string;
        display_name: string;
      }>;

      const outgoingRows = (await sql`
        SELECT f.id AS request_id, u.id AS user_id, u.username, u.display_name
        FROM friendships f
        JOIN users u ON u.id = f.addressee_id
        WHERE f.requester_id = ${uid} AND f.status = 'pending'
        ORDER BY f.created_at DESC
      `) as Array<{
        request_id: string;
        user_id: string;
        username: string;
        display_name: string;
      }>;

      return res.status(200).json({
        inviteCode: meRows[0].invite_code,
        shareAnswers: meRows[0].share_answers,
        friends: friendRows.map((r) => ({
          id: r.id,
          username: r.username,
          displayName: r.display_name,
          currentStreak: r.current_streak,
          bestStreak: r.best_streak,
        })),
        incomingRequests: incomingRows.map((r) => ({
          requestId: r.request_id,
          userId: r.user_id,
          username: r.username,
          displayName: r.display_name,
        })),
        outgoingRequests: outgoingRows.map((r) => ({
          requestId: r.request_id,
          userId: r.user_id,
          username: r.username,
          displayName: r.display_name,
        })),
      });
    }

    if (req.method === 'POST') {
      if (!verifyMutatingRequest(req, res, isProd)) {
        return;
      }
      if (
        !(await enforceRateLimit(
          sql,
          res,
          `friends:mut:${uid}`,
          30,
          600,
        ))
      ) {
        return;
      }

      const body = getJsonObjectBody(req);
      if (!body) {
        return res.status(400).json({ error: 'Invalid request body.' });
      }
      const action = getAction(req, body);

      if (action === 'add-by-username') {
        if (
          !(await enforceRateLimit(
            sql,
            res,
            `friends:add:${uid}`,
            15,
            600,
            'Too many friend requests. Please wait a few minutes.',
          ))
        ) {
          return;
        }

        if (typeof body.username !== 'string') {
          return res.status(400).json({ error: 'Enter a username to add.' });
        }
        const targetUsername = normalizeUsername(body.username);
        const usernameErr = validateUsername(targetUsername);
        if (usernameErr) {
          return res.status(400).json({ error: usernameErr });
        }

        const targetRows = (await sql`
          SELECT id, username, display_name
          FROM users
          WHERE username = ${targetUsername}
          LIMIT 1
        `) as Array<{ id: string; username: string; display_name: string }>;
        const target = targetRows[0];
        if (!target) {
          return res.status(404).json({ error: `No player found with @${targetUsername}.` });
        }
        if (target.id === uid) {
          return res.status(400).json({ error: 'You cannot add yourself as a friend.' });
        }

        const existing = (await sql`
          SELECT id, requester_id, status
          FROM friendships
          WHERE (requester_id = ${uid} AND addressee_id = ${target.id})
             OR (requester_id = ${target.id} AND addressee_id = ${uid})
          LIMIT 1
        `) as Array<{ id: string; requester_id: string; status: string }>;

        if (existing[0]) {
          if (existing[0].status === 'accepted') {
            return res.status(200).json({ status: 'already_friends', targetUsername: target.username });
          }
          if (existing[0].requester_id === target.id) {
            await sql`
              UPDATE friendships SET status = 'accepted' WHERE id = ${existing[0].id}
            `;
            return res.status(200).json({ status: 'accepted', targetUsername: target.username });
          }
          return res.status(200).json({ status: 'already_pending', targetUsername: target.username });
        }

        const counts = (await sql`
          SELECT
            COUNT(*) FILTER (WHERE status = 'accepted')::integer AS friend_count,
            COUNT(*) FILTER (WHERE status = 'pending' AND requester_id = ${uid})::integer AS outgoing_count
          FROM friendships
          WHERE requester_id = ${uid} OR addressee_id = ${uid}
        `) as Array<{ friend_count: number; outgoing_count: number }>;

        if ((counts[0]?.friend_count ?? 0) >= MAX_FRIENDS) {
          return res.status(400).json({ error: `You can have at most ${MAX_FRIENDS} friends.` });
        }
        if ((counts[0]?.outgoing_count ?? 0) >= MAX_PENDING_OUTGOING) {
          return res.status(400).json({ error: 'You have too many pending outgoing friend requests.' });
        }

        try {
          await sql`
            INSERT INTO friendships (id, requester_id, addressee_id, status)
            VALUES (${randomUUID()}, ${uid}, ${target.id}, 'pending')
          `;
        } catch (err) {
          if (getPgErrorCode(err) === '23505') {
            return res.status(200).json({ status: 'already_pending', targetUsername: target.username });
          }
          throw err;
        }
        return res.status(201).json({ status: 'pending', targetUsername: target.username });
      }

      if (action === 'accept-invite') {
        if (typeof body.inviteCode !== 'string') {
          return res.status(400).json({ error: 'Invalid invite link.' });
        }
        const inviteCode = body.inviteCode.trim();
        if (!isValidInviteCode(inviteCode)) {
          return res.status(400).json({ error: 'Invalid invite link.' });
        }

        const inviterRows = (await sql`
          SELECT id, username, display_name
          FROM users
          WHERE invite_code = ${inviteCode}
          LIMIT 1
        `) as Array<{ id: string; username: string; display_name: string }>;
        const inviter = inviterRows[0];
        if (!inviter) {
          return res.status(404).json({ error: 'That invite link is expired or invalid.' });
        }
        if (inviter.id === uid) {
          return res.status(400).json({ error: 'That is your own invite link.' });
        }

        const existing = (await sql`
          SELECT id, status
          FROM friendships
          WHERE (requester_id = ${uid} AND addressee_id = ${inviter.id})
             OR (requester_id = ${inviter.id} AND addressee_id = ${uid})
          LIMIT 1
        `) as Array<{ id: string; status: string }>;

        if (existing[0]) {
          if (existing[0].status !== 'accepted') {
            await sql`UPDATE friendships SET status = 'accepted' WHERE id = ${existing[0].id}`;
          }
        } else {
          const countRows = (await sql`
            SELECT COUNT(*)::integer AS friend_count
            FROM friendships
            WHERE status = 'accepted'
              AND (requester_id = ${uid} OR addressee_id = ${uid})
          `) as Array<{ friend_count: number }>;
          if ((countRows[0]?.friend_count ?? 0) >= MAX_FRIENDS) {
            return res.status(400).json({ error: `You can have at most ${MAX_FRIENDS} friends.` });
          }

          try {
            await sql`
              INSERT INTO friendships (id, requester_id, addressee_id, status)
              VALUES (${randomUUID()}, ${inviter.id}, ${uid}, 'accepted')
            `;
          } catch (err) {
            if (getPgErrorCode(err) !== '23505') {
              throw err;
            }
          }
        }

        return res.status(200).json({
          status: 'accepted',
          friend: {
            id: inviter.id,
            username: inviter.username,
            displayName: inviter.display_name,
          },
        });
      }

      if (action === 'respond') {
        if (typeof body.requestId !== 'string' || typeof body.accept !== 'boolean') {
          return res.status(400).json({ error: 'Invalid friend request response.' });
        }
        const requestId = body.requestId.trim();
        if (!isValidUuid(requestId)) {
          return res.status(400).json({ error: 'Invalid requestId.' });
        }
        if (body.accept) {
          const countRows = (await sql`
            SELECT COUNT(*)::integer AS friend_count
            FROM friendships
            WHERE status = 'accepted'
              AND (requester_id = ${uid} OR addressee_id = ${uid})
          `) as Array<{ friend_count: number }>;
          if ((countRows[0]?.friend_count ?? 0) >= MAX_FRIENDS) {
            return res.status(400).json({ error: `You can have at most ${MAX_FRIENDS} friends.` });
          }

          await sql`
            UPDATE friendships
            SET status = 'accepted'
            WHERE id = ${requestId} AND addressee_id = ${uid} AND status = 'pending'
          `;
        } else {
          await sql`
            DELETE FROM friendships
            WHERE id = ${requestId} AND (addressee_id = ${uid} OR requester_id = ${uid})
          `;
        }
        return res.status(200).json({ ok: true });
      }

      if (action === 'remove') {
        if (typeof body.friendId !== 'string') {
          return res.status(400).json({ error: 'Missing friendId.' });
        }
        const friendId = body.friendId.trim();
        if (!isValidUuid(friendId)) {
          return res.status(400).json({ error: 'Invalid friendId.' });
        }
        await sql`
          DELETE FROM friendships
          WHERE (requester_id = ${uid} AND addressee_id = ${friendId})
             OR (requester_id = ${friendId} AND addressee_id = ${uid})
        `;
        return res.status(200).json({ ok: true });
      }

      if (action === 'rotate-invite') {
        if (
          !(await enforceRateLimit(
            sql,
            res,
            `friends:rotate:${uid}`,
            10,
            3600,
            'Too many invite resets. Please try again later.',
          ))
        ) {
          return;
        }

        for (let attempt = 0; attempt < 5; attempt += 1) {
          const nextCode = generateInviteCode();
          try {
            await sql`
              UPDATE users SET invite_code = ${nextCode} WHERE id = ${uid}
            `;
            return res.status(200).json({ inviteCode: nextCode });
          } catch (err) {
            if (getPgErrorCode(err) === '23505') {
              continue;
            }
            throw err;
          }
        }
        return res.status(500).json({ error: 'Could not rotate invite code.' });
      }

      return res.status(400).json({ error: 'Unknown friends action.' });
    }

    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('[/api/friends] error:', err);
    return res.status(500).json({ error: 'Friends service error.' });
  }
}
