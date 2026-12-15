import { neon } from '@neondatabase/serverless';

export type SqlClient = ReturnType<typeof neon>;

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getSql(): SqlClient {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('DATABASE_URL is not configured');
  }
  return neon(url);
}

let schemaReadyPromise: Promise<void> | null = null;

export async function ensureSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const sql = getSql();
      await sql`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          display_name TEXT NOT NULL,
          email TEXT UNIQUE,
          google_sub TEXT UNIQUE,
          password_hash TEXT,
          invite_code TEXT UNIQUE NOT NULL,
          share_answers BOOLEAN NOT NULL DEFAULT TRUE,
          current_streak INTEGER NOT NULL DEFAULT 0,
          best_streak INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS friendships (
          id TEXT PRIMARY KEY,
          requester_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          addressee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          status TEXT NOT NULL CHECK (status IN ('pending', 'accepted')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CHECK (requester_id <> addressee_id),
          UNIQUE (requester_id, addressee_id)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS daily_scores (
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          date_key TEXT NOT NULL,
          edition_number INTEGER NOT NULL,
          total_score INTEGER NOT NULL CHECK (total_score >= 0 AND total_score <= 500),
          round_scores JSONB NOT NULL,
          round_guesses JSONB,
          completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, date_key)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS rate_limits (
          bucket_key TEXT PRIMARY KEY,
          count INTEGER NOT NULL,
          reset_at TIMESTAMPTZ NOT NULL
        )
      `;

      // Defensive indexes & unordered friendship uniqueness
      await sql`
        CREATE UNIQUE INDEX IF NOT EXISTS friendships_pair_unique_idx
        ON friendships (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id))
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS friendships_addressee_status_idx
        ON friendships (addressee_id, status)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS daily_scores_date_key_idx
        ON daily_scores (date_key)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS sessions_user_id_idx
        ON sessions (user_id)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS sessions_expires_at_idx
        ON sessions (expires_at)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS rate_limits_reset_at_idx
        ON rate_limits (reset_at)
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}
