import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDbConfigured } from '../server/db.js';
import { getSessionUserId } from '../server/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isDbConfigured()) {
    return res.status(503).json({ error: 'Database is not connected yet.' });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const uid = getSessionUserId(req.headers.cookie);
    if (!uid) {
      return res.status(401).json({ error: 'Sign in required.' });
    }

    if (req.method === 'POST') {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const dateKey = String(body.dateKey ?? '').trim();
      const editionNumber = Number(body.editionNumber ?? 1);
      const totalScore = Number(body.totalScore ?? 0);
      const roundScores = Array.isArray(body.roundScores)
        ? body.roundScores.map((n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0))))
        : [];
      const roundGuesses = Array.isArray(body.roundGuesses) ? body.roundGuesses : null;
      const currentStreak = Math.max(0, Math.floor(Number(body.currentStreak) || 0));
      const bestStreak = Math.max(currentStreak, Math.floor(Number(body.bestStreak) || 0));

      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
        return res.status(400).json({ error: 'Invalid dateKey.' });
      }
      if (!Number.isFinite(totalScore) || totalScore < 0 || totalScore > 500) {
        return res.status(400).json({ error: 'Invalid totalScore.' });
      }

      await sql`
        INSERT INTO daily_scores (user_id, date_key, edition_number, total_score, round_scores, round_guesses)
        VALUES (
          ${uid},
          ${dateKey},
          ${Math.max(1, Math.floor(editionNumber))},
          ${Math.round(totalScore)},
          ${JSON.stringify(roundScores)}::jsonb,
          ${roundGuesses ? JSON.stringify(roundGuesses) : null}::jsonb
        )
        ON CONFLICT (user_id, date_key)
        DO UPDATE SET
          total_score = EXCLUDED.total_score,
          round_scores = EXCLUDED.round_scores,
          round_guesses = EXCLUDED.round_guesses,
          completed_at = NOW()
      `;

      await sql`
        UPDATE users
        SET current_streak = GREATEST(current_streak, ${currentStreak}),
            best_streak = GREATEST(best_streak, ${bestStreak})
        WHERE id = ${uid}
      `;

      return res.status(200).json({ ok: true });
    }

    if (req.method === 'GET') {
      const dateKey = typeof req.query.dateKey === 'string' ? req.query.dateKey.trim() : '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
        return res.status(400).json({ error: 'Missing or invalid dateKey.' });
      }

      // Fetch viewer + accepted friends alongside their score row for dateKey
      const rows = (await sql`
        WITH circle AS (
          SELECT ${uid}::text AS member_id
          UNION
          SELECT CASE
            WHEN requester_id = ${uid} THEN addressee_id
            ELSE requester_id
          END AS member_id
          FROM friendships
          WHERE status = 'accepted'
            AND (requester_id = ${uid} OR addressee_id = ${uid})
        )
        SELECT
          u.id,
          u.username,
          u.display_name,
          u.share_answers,
          u.current_streak,
          ds.total_score,
          ds.round_scores,
          ds.round_guesses,
          ds.completed_at
        FROM circle c
        JOIN users u ON u.id = c.member_id
        LEFT JOIN daily_scores ds
          ON ds.user_id = u.id AND ds.date_key = ${dateKey}
      `) as Array<{
        id: string;
        username: string;
        display_name: string;
        share_answers: boolean;
        current_streak: number;
        total_score: number | null;
        round_scores: number[] | null;
        round_guesses: number[][] | null;
        completed_at: string | null;
      }>;

      const viewerRow = rows.find((r) => r.id === uid);
      const viewerCompleted = viewerRow !== undefined && viewerRow.total_score !== null;

      const sorted = [...rows].sort((a, b) => {
        const aDone = a.total_score !== null;
        const bDone = b.total_score !== null;
        if (aDone && bDone) {
          if (viewerCompleted) {
            return (b.total_score ?? 0) - (a.total_score ?? 0);
          }
          return a.display_name.localeCompare(b.display_name);
        }
        if (aDone !== bDone) return aDone ? -1 : 1;
        return a.display_name.localeCompare(b.display_name);
      });

      let rankCounter = 0;
      const entries = sorted.map((row) => {
        const finished = row.total_score !== null;
        const isSelf = row.id === uid;
        if (finished && viewerCompleted) {
          rankCounter += 1;
        }
        const canSeeScores = isSelf || viewerCompleted;
        return {
          userId: row.id,
          username: row.username,
          displayName: row.display_name,
          isSelf,
          currentStreak: row.current_streak,
          status: finished ? 'finished' : 'pending',
          rank: finished && viewerCompleted ? rankCounter : null,
          totalScore: finished && canSeeScores ? row.total_score : null,
          roundScores: finished && canSeeScores ? row.round_scores : null,
          roundGuesses:
            finished && canSeeScores && (isSelf || row.share_answers)
              ? row.round_guesses
              : null,
        };
      });

      return res.status(200).json({
        dateKey,
        viewerCompleted,
        entries,
      });
    }

    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('[/api/scores] error:', err);
    return res.status(500).json({ error: 'Leaderboard service error.' });
  }
}
