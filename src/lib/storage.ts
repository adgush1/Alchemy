import type {
  DailyProgress,
  PlayerStats,
  Puzzle,
  ThemeMode,
} from '../types/game';
import { createInitialGuess } from './scoring';

const DAILY_PROGRESS_PREFIX = 'concoct:v2:daily:';
const ARCHIVE_PROGRESS_PREFIX = 'concoct:v2:archive:';
const COMPLETED_EDITIONS_KEY = 'concoct:v2:completed-editions';
const STATS_KEY = 'concoct:v2:stats';
const THEME_KEY = 'concoct:theme';
const MUTED_KEY = 'concoct:muted';
const ONBOARDING_KEY = 'concoct:v1:onboarding-done';
const MS_PER_DAY = 86_400_000;

export type CompletedEditionsMap = Record<
  number,
  { totalScore: number; completedAt: string }
>;

function getStorage(): Storage | null {
  try {
    if (typeof globalThis === 'undefined') return null;
    const storage = globalThis.localStorage;
    if (!storage) return null;
    return storage;
  } catch {
    return null;
  }
}

function readJson<T>(key: string): T | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or private-browsing storage errors
  }
}

function createDefaultProgress(
  dateKey: string,
  editionNumber: number,
  puzzles: Puzzle[]
): DailyProgress {
  const draftGuesses: Record<number, number[]> = {};
  const lockedLayers: Record<number, boolean[]> = {};

  puzzles.forEach((puzzle, index) => {
    draftGuesses[index] = createInitialGuess(puzzle.ingredients.length);
    lockedLayers[index] = puzzle.ingredients.map(() => false);
  });

  return {
    editionNumber,
    dateKey,
    currentRound: 0,
    draftGuesses,
    lockedLayers,
    results: {},
    completed: false,
    totalScore: 0,
  };
}

function hydrateProgress(
  stored: Partial<DailyProgress> | null,
  dateKey: string,
  editionNumber: number,
  puzzles: Puzzle[]
): DailyProgress {
  const base = createDefaultProgress(dateKey, editionNumber, puzzles);
  if (!stored || stored.editionNumber !== editionNumber) {
    return base;
  }

  const draftGuesses: Record<number, number[]> = { ...base.draftGuesses };
  const lockedLayers: Record<number, boolean[]> = { ...base.lockedLayers };
  const validResults: DailyProgress['results'] = {};

  puzzles.forEach((puzzle, index) => {
    const len = puzzle.ingredients.length;
    const candidateGuess = stored.draftGuesses?.[index];
    if (
      Array.isArray(candidateGuess) &&
      candidateGuess.length === len &&
      candidateGuess.every((n) => typeof n === 'number' && Number.isFinite(n))
    ) {
      draftGuesses[index] = [...candidateGuess];
    }

    const candidateLocks = stored.lockedLayers?.[index];
    if (
      Array.isArray(candidateLocks) &&
      candidateLocks.length === len &&
      candidateLocks.every((b) => typeof b === 'boolean')
    ) {
      lockedLayers[index] = [...candidateLocks];
    }

    const candidateResult = stored.results?.[index];
    if (
      candidateResult &&
      candidateResult.puzzleId === puzzle.id &&
      typeof candidateResult.score === 'number' &&
      Number.isFinite(candidateResult.score) &&
      candidateResult.score >= 0 &&
      candidateResult.score <= 100 &&
      Array.isArray(candidateResult.guess) &&
      candidateResult.guess.length === len &&
      candidateResult.guess.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100) &&
      Array.isArray(candidateResult.actual) &&
      candidateResult.actual.length === len &&
      candidateResult.actual.every(
        (val, idx) => val === puzzle.ingredients[idx]?.percentage
      )
    ) {
      validResults[index] = candidateResult;
    }
  });

  const maxRoundIndex = Math.max(0, puzzles.length - 1);
  const currentRound =
    typeof stored.currentRound === 'number' && Number.isFinite(stored.currentRound)
      ? Math.max(0, Math.min(maxRoundIndex, Math.floor(stored.currentRound)))
      : 0;
  const completedCount = Object.keys(validResults).length;
  const storedResultsCount = Object.keys(stored.results ?? {}).length;
  const isCompleted =
    storedResultsCount > 0
      ? completedCount >= puzzles.length && puzzles.length > 0
      : Boolean(stored.completed);
  const computedTotal = Object.values(validResults).reduce(
    (sum, item) => sum + item.score,
    0
  );

  return {
    editionNumber,
    dateKey,
    currentRound,
    draftGuesses,
    lockedLayers,
    results: validResults,
    completed: isCompleted,
    totalScore: computedTotal,
  };
}

/**
 * Loads saved progress for a specific Daily Edition dateKey.
 * Returns `null` when called with only `dateKey` and no saved entry exists,
 * or hydrates/initializes defaults when `editionNumber` and `puzzles` are provided.
 */
export function loadDailyProgress(dateKey: string): DailyProgress | null;
export function loadDailyProgress(
  dateKey: string,
  editionNumber: number,
  puzzles: Puzzle[]
): DailyProgress;
export function loadDailyProgress(
  dateKey: string,
  editionNumber?: number,
  puzzles?: Puzzle[]
): DailyProgress | null {
  const stored = readJson<DailyProgress>(`${DAILY_PROGRESS_PREFIX}${dateKey}`);
  if (editionNumber === undefined || puzzles === undefined) {
    return stored && stored.dateKey === dateKey ? stored : null;
  }
  if (!stored || stored.dateKey !== dateKey) {
    return createDefaultProgress(dateKey, editionNumber, puzzles);
  }
  return hydrateProgress(stored, dateKey, editionNumber, puzzles);
}

/**
 * Persists Daily Edition progress keyed by dateKey.
 */
export function saveDailyProgress(progress: DailyProgress): void {
  writeJson(`${DAILY_PROGRESS_PREFIX}${progress.dateKey}`, progress);
}

/**
 * Loads saved progress for an Archive Edition.
 * Returns `null` when called with only `editionNumber` and no saved entry exists,
 * or hydrates/initializes defaults when `puzzles` are provided.
 */
export function loadArchiveProgress(editionNumber: number): DailyProgress | null;
export function loadArchiveProgress(
  editionNumber: number,
  puzzles: Puzzle[]
): DailyProgress;
export function loadArchiveProgress(
  editionNumber: number,
  puzzles?: Puzzle[]
): DailyProgress | null {
  const archiveDateKey = `archive-${editionNumber}`;
  const stored = readJson<DailyProgress>(
    `${ARCHIVE_PROGRESS_PREFIX}${editionNumber}`
  );
  if (puzzles === undefined) {
    return stored && stored.editionNumber === editionNumber ? stored : null;
  }
  return hydrateProgress(stored, archiveDateKey, editionNumber, puzzles);
}

/**
 * Persists Archive Edition progress keyed by editionNumber.
 */
export function saveArchiveProgress(progress: DailyProgress): void {
  writeJson(`${ARCHIVE_PROGRESS_PREFIX}${progress.editionNumber}`, progress);
}

/**
 * Loads the map of completed edition numbers to best score and timestamp.
 */
export function loadCompletedEditions(): CompletedEditionsMap {
  const stored = readJson<unknown>(COMPLETED_EDITIONS_KEY);
  const safe: CompletedEditionsMap = {};
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
    return safe;
  }
  for (const [key, val] of Object.entries(stored as Record<string, unknown>)) {
    const editionNum = Number(key);
    if (!Number.isInteger(editionNum) || editionNum < 1) continue;
    if (
      val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      typeof (val as { totalScore?: unknown }).totalScore === 'number' &&
      Number.isFinite((val as { totalScore: number }).totalScore) &&
      typeof (val as { completedAt?: unknown }).completedAt === 'string'
    ) {
      safe[editionNum] = {
        totalScore: Math.max(0, Math.min(500, Math.round((val as { totalScore: number }).totalScore))),
        completedAt: (val as { completedAt: string }).completedAt.slice(0, 64),
      };
    }
  }
  return safe;
}

function createDefaultStats(): PlayerStats {
  return {
    editionsPlayed: 0,
    editionsCompleted: 0,
    currentStreak: 0,
    maxStreak: 0,
    lastCompletedDateKey: null,
    totalPurityPoints: 0,
    distribution: [0, 0, 0, 0, 0],
  };
}

/**
 * Loads cumulative player statistics from storage.
 */
export function loadStats(): PlayerStats {
  const stored = readJson<Partial<PlayerStats>>(STATS_KEY);
  if (!stored || typeof stored !== 'object') {
    return createDefaultStats();
  }
  const dist = Array.isArray(stored.distribution) && stored.distribution.length === 5
    ? (stored.distribution.map((n) =>
        typeof n === 'number' && Number.isFinite(n) ? n : 0
      ) as [number, number, number, number, number])
    : ([0, 0, 0, 0, 0] as [number, number, number, number, number]);

  return {
    editionsPlayed:
      typeof stored.editionsPlayed === 'number' ? stored.editionsPlayed : 0,
    editionsCompleted:
      typeof stored.editionsCompleted === 'number'
        ? stored.editionsCompleted
        : 0,
    currentStreak:
      typeof stored.currentStreak === 'number' ? stored.currentStreak : 0,
    maxStreak: typeof stored.maxStreak === 'number' ? stored.maxStreak : 0,
    lastCompletedDateKey:
      typeof stored.lastCompletedDateKey === 'string'
        ? stored.lastCompletedDateKey
        : null,
    totalPurityPoints:
      typeof stored.totalPurityPoints === 'number'
        ? stored.totalPurityPoints
        : 0,
    distribution: dist,
  };
}

function getDistributionBucket(totalScore: number): number {
  if (totalScore < 200) return 0;
  if (totalScore < 300) return 1;
  if (totalScore < 400) return 2;
  if (totalScore < 450) return 3;
  return 4;
}

function parseDayMs(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function isNextCalendarDay(prevKey: string | null, nextKey: string): boolean {
  if (!prevKey) return false;
  const prevMs = parseDayMs(prevKey);
  const nextMs = parseDayMs(nextKey);
  if (prevMs === null || nextMs === null) return false;
  return Math.round((nextMs - prevMs) / MS_PER_DAY) === 1;
}

/**
 * Records completion of a Daily or Archive edition, updating completed editions map,
 * score distribution, total purity points, and daily streak when `isDaily` is true.
 */
export function recordEditionCompletion(
  dateKey: string,
  editionNumber: number,
  totalScore: number,
  isDaily: boolean
): PlayerStats;
export function recordEditionCompletion(
  editionNumber: number,
  dateKey: string,
  totalScore: number,
  isDaily: boolean
): PlayerStats;
export function recordEditionCompletion(
  dateKeyOrEdition: string | number,
  editionOrDateKey: number | string,
  totalScore: number,
  isDaily: boolean
): PlayerStats {
  const dateKey =
    typeof dateKeyOrEdition === 'string'
      ? dateKeyOrEdition
      : String(editionOrDateKey);
  const editionNumber =
    typeof dateKeyOrEdition === 'number'
      ? dateKeyOrEdition
      : Number(editionOrDateKey);

  const stats = loadStats();
  const completedEditions = loadCompletedEditions();
  const previousRecord = completedEditions[editionNumber];
  const nowIso = new Date().toISOString();

  completedEditions[editionNumber] = {
    totalScore: previousRecord
      ? Math.max(previousRecord.totalScore, totalScore)
      : totalScore,
    completedAt: nowIso,
  };
  writeJson(COMPLETED_EDITIONS_KEY, completedEditions);

  if (isDaily) {
    if (stats.lastCompletedDateKey !== dateKey) {
      stats.editionsPlayed += 1;
      stats.editionsCompleted += 1;
      stats.totalPurityPoints += totalScore;
      const bucket = getDistributionBucket(totalScore);
      stats.distribution[bucket] += 1;
      stats.currentStreak = isNextCalendarDay(
        stats.lastCompletedDateKey,
        dateKey
      )
        ? stats.currentStreak + 1
        : 1;
      stats.maxStreak = Math.max(stats.maxStreak, stats.currentStreak);
      stats.lastCompletedDateKey = dateKey;
      writeJson(STATS_KEY, stats);
    }
    return stats;
  }

  if (!previousRecord) {
    stats.editionsPlayed += 1;
    stats.editionsCompleted += 1;
    stats.totalPurityPoints += totalScore;
    const bucket = getDistributionBucket(totalScore);
    stats.distribution[bucket] += 1;
    writeJson(STATS_KEY, stats);
  }

  return stats;
}

/**
 * Loads the persisted theme preference, defaulting to 'light'.
 */
export function loadTheme(): ThemeMode {
  const storage = getStorage();
  if (!storage) return 'light';
  try {
    const val = storage.getItem(THEME_KEY);
    return val === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/**
 * Saves the player's theme preference.
 */
export function saveTheme(theme: ThemeMode): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Loads the persisted audio mute preference, defaulting to false.
 */
export function loadMuted(): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    return storage.getItem(MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Saves the player's audio mute preference.
 */
export function saveMuted(muted: boolean): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(MUTED_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

/**
 * Returns whether the player has already completed the first-time interactive guide.
 */
export function loadOnboardingDone(): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    return storage.getItem(ONBOARDING_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Persists completion of the first-time interactive guide.
 */
export function saveOnboardingDone(done: boolean): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(ONBOARDING_KEY, done ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}
