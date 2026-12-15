import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getSql, isDbConfigured } from '../server/db.js';
import { authenticateSession, buildSessionCookie } from '../server/auth.js';
import { enforceRateLimit } from '../server/rateLimit.js';
import {
  applyApiSecurityHeaders,
  getJsonObjectBody,
  isDateKeyWithinDailyWindow,
  isValidDateKey,
  verifyMutatingRequest,
} from '../server/security.js';
import {
  getEditionByNumber,
  getEditionNumberForDate,
  ROUNDS_PER_EDITION,
} from '../src/data/puzzles.js';
import { calculatePurityScore } from '../src/lib/scoring.js';

const MS_PER_DAY = 86_400_000;

function dateKeyToUtcDay(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

/**
 * Authoritatively computes current and best consecutive-day streaks from
 * verified daily_scores rows in Postgres (never trusts client-supplied streaks).
 */
export function computeStreaksFromDateKeys(dateKeys: string[]): {
  currentStreak: number;
  bestStreak: number;
} {
  const uniqueDays = Array.from(
    new Set(dateKeys.filter(isValidDateKey).map(dateKeyToUtcDay)),
  ).sort((a, b) => a - b);

  if (uniqueDays.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  let bestStreak = 1;
  let running = 1;
  for (let i = 1; i < uniqueDays.length; i += 1) {
    if (uniqueDays[i] === uniqueDays[i - 1] + 1) {
      running += 1;
      if (running > bestStreak) {
        bestStreak = running;
      }
    } else {
      running = 1;
    }
  }

  // Current streak is the trailing consecutive run ending at the latest played day
  return { currentStreak: running, bestStreak };
}

/**
 * Validates and scores submitted roundGuesses against the canonical edition
 * puzzles on the server so clients cannot forge scores or store arbitrary JSON.
 */
export function verifyAndScoreDailySubmission(
  dateKey: string,
  rawRoundGuesses: unknown,
): {
  editionNumber: number;
  roundGuesses: number[][];
  roundScores: number[];
  totalScore: number;
} | null {
  if (!Array.isArray(rawRoundGuesses) || rawRoundGuesses.length !== ROUNDS_PER_EDITION) {
    return null;
  }

  const editionNumber = getEditionNumberForDate(dateKey);
  const puzzles = getEditionByNumber(editionNumber);
  if (puzzles.length !== ROUNDS_PER_EDITION) {
    return null;
  }

  const sanitizedGuesses: number[][] = [];
  const roundScores: number[] = [];

  for (let i = 0; i < ROUNDS_PER_EDITION; i += 1) {
    const puzzle = puzzles[i];
    const candidate = rawRoundGuesses[i];
    if (
      !Array.isArray(candidate) ||
      candidate.length !== puzzle.ingredients.length
    ) {
      return null;
    }

    let sum = 0;
    const cleanGuess: number[] = [];
    for (const val of candidate) {
      if (
        typeof val !== 'number' ||
        !Number.isInteger(val) ||
        val < 0 ||
        val > 100
      ) {
        return null;
      }
      sum += val;
      cleanGuess.push(val);
    }

    if (sum !== 100) {
      return null;
    }

    const actual = puzzle.ingredients.map((ing) => ing.percentage);
    const score = calculatePurityScore(cleanGuess, actual);
    sanitizedGuesses.push(cleanGuess);
    roundScores.push(score);
  }

  const totalScore = roundScores.reduce((acc, s) => acc + s, 0);
  return {
    editionNumber,
    roundGuesses: sanitizedGuesses,
    roundScores,
    totalScore,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyApiSecurityHeaders(res);

  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

  if (!isDbConfigured()) {
    return res.status(503).json({ error: 'Leaderboard service is temporarily unavailable.' });
  }

  try {
    await ensureSchema();
    const sql = getSql();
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

    if (req.method === 'POST') {
      if (!verifyMutatingRequest(req, res, isProd)) {
        return;
      }
      if (
        !(await enforceRateLimit(
          sql,
          res,
          `scores:post:${uid}`,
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

      if (typeof body.dateKey !== 'string') {
        return res.status(400).json({ error: 'Invalid dateKey.' });
      }
      const dateKey = body.dateKey.trim();
      if (!isDateKeyWithinDailyWindow(dateKey)) {
        return res.status(400).json({ error: 'Scores can only be submitted for today’s daily edition.' });
      }

      const verified = verifyAndScoreDailySubmission(dateKey, body.roundGuesses);
      if (!verified) {
        return res.status(400).json({ error: 'Invalid round guesses.' });
      }

      // First submission for (user_id, date_key) is immutable to prevent score overwriting
      await sql`
        INSERT INTO daily_scores (user_id, date_key, edition_number, total_score, round_scores, round_guesses)
        VALUES (
          ${uid},
          ${dateKey},
          ${verified.editionNumber},
          ${verified.totalScore},
          ${JSON.stringify(verified.roundScores)}::jsonb,
          ${JSON.stringify(verified.roundGuesses)}::jsonb
        )
        ON CONFLICT (user_id, date_key)
        DO NOTHING
      `;

      // Recompute streaks authoritatively from recorded daily_scores
      const historyRows = (await sql`
        SELECT date_key
        FROM daily_scores
        WHERE user_id = ${uid}
        ORDER BY date_key ASC
      `) as Array<{ date_key: string }>;

      const { currentStreak, bestStreak } = computeStreaksFromDateKeys(
        historyRows.map((r) => r.date_key),
      );

      await sql`
        UPDATE users
        SET current_streak = ${currentStreak},
            best_streak = GREATEST(best_streak, ${bestStreak})
        WHERE id = ${uid}
      `;

      return res.status(200).json({
        ok: true,
        totalScore: verified.totalScore,
        roundScores: verified.roundScores,
        currentStreak,
        bestStreak,
      });
    }

    if (req.method === 'GET') {
      if (
        !(await enforceRateLimit(
          sql,
          res,
          `scores:get:${uid}`,
          60,
          300,
        ))
      ) {
        return;
      }

      const dateKey = typeof req.query.dateKey === 'string' ? req.query.dateKey.trim() : '';
      if (!isValidDateKey(dateKey)) {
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
