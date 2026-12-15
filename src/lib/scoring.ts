import type { Puzzle, RankTier, RoundResult } from '../types/game';

/**
 * Calculates a 0..100 purity score from L1 distance between guessed and actual integer percentages.
 */
export function calculatePurityScore(guess: number[], actual: number[]): number {
  const length = Math.max(guess.length, actual.length);
  let totalAbsDiff = 0;
  for (let i = 0; i < length; i++) {
    totalAbsDiff += Math.abs((guess[i] ?? 0) - (actual[i] ?? 0));
  }
  return Math.max(0, Math.min(100, Math.round(100 - totalAbsDiff / 2)));
}

/**
 * Maps an edition score (default out of 500) to an alchemical Rank Tier.
 */
export function getRankTier(score: number, maxScore = 500): RankTier {
  if (maxScore <= 0) {
    return 'Volatile Mix';
  }
  const pct = (score / maxScore) * 100;
  if (pct >= 90) return 'Master Alchemist';
  if (pct >= 78) return 'Apothecary';
  if (pct >= 64) return 'Apprentice';
  if (pct >= 45) return 'Tinkerer';
  return 'Volatile Mix';
}

/**
 * Maps a single-round 0..100 purity score to a semantic feedback tone.
 */
export function getScoreTone(
  score: number
): 'master' | 'close' | 'warm' | 'off' {
  if (score >= 90) return 'master';
  if (score >= 75) return 'close';
  if (score >= 55) return 'warm';
  return 'off';
}

/**
 * Creates a balanced initial integer guess array of length `count` summing strictly to 100.
 */
export function createInitialGuess(count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(100 / count);
  const remainder = 100 % count;
  return Array.from({ length: count }, (_, idx) =>
    idx < remainder ? base + 1 : base
  );
}

/**
 * Adjusts proportions when dragging caliper `dividerIndex` (between `dividerIndex` and `dividerIndex + 1`)
 * so the cumulative sum of layers `0..dividerIndex` equals `targetCumulative` (clamped by locks).
 * Locked layers are never mutated, and the returned integer array always sums to 100.
 */
export function redistributeLayers(
  values: number[],
  dividerIndex: number,
  targetCumulative: number,
  locked?: boolean[]
): number[] {
  const n = values.length;
  if (
    n < 2 ||
    !Number.isInteger(dividerIndex) ||
    dividerIndex < 0 ||
    dividerIndex >= n - 1
  ) {
    return [...values];
  }

  let hasTopUnlocked = false;
  let minTop = 0;
  for (let i = 0; i <= dividerIndex; i++) {
    if (locked?.[i]) {
      minTop += values[i];
    } else {
      hasTopUnlocked = true;
    }
  }

  let hasBottomUnlocked = false;
  let bottomLockedSum = 0;
  for (let i = dividerIndex + 1; i < n; i++) {
    if (locked?.[i]) {
      bottomLockedSum += values[i];
    } else {
      hasBottomUnlocked = true;
    }
  }

  if (!hasTopUnlocked || !hasBottomUnlocked) {
    return [...values];
  }

  const maxTop = 100 - bottomLockedSum;
  if (minTop > maxTop) {
    return [...values];
  }

  const clampedTarget = Math.max(
    minTop,
    Math.min(maxTop, Math.round(targetCumulative))
  );
  const next = values.map((v, idx) =>
    locked?.[idx] ? values[idx] : Math.max(0, Math.round(v))
  );

  // Adjust top side (0..dividerIndex) starting at dividerIndex and cascading upward
  let currentTop = 0;
  for (let i = 0; i <= dividerIndex; i++) {
    currentTop += next[i];
  }
  let diffTop = clampedTarget - currentTop;
  if (diffTop > 0) {
    for (let i = dividerIndex; i >= 0; i--) {
      if (!locked?.[i]) {
        next[i] += diffTop;
        break;
      }
    }
  } else if (diffTop < 0) {
    let toRemove = -diffTop;
    for (let i = dividerIndex; i >= 0 && toRemove > 0; i--) {
      if (locked?.[i]) continue;
      const take = Math.min(next[i], toRemove);
      next[i] -= take;
      toRemove -= take;
    }
  }

  // Adjust bottom side (dividerIndex + 1..n - 1) starting at dividerIndex + 1 and cascading downward
  const targetBottom = 100 - clampedTarget;
  let currentBottom = 0;
  for (let i = dividerIndex + 1; i < n; i++) {
    currentBottom += next[i];
  }
  let diffBottom = targetBottom - currentBottom;
  if (diffBottom > 0) {
    for (let i = dividerIndex + 1; i < n; i++) {
      if (!locked?.[i]) {
        next[i] += diffBottom;
        break;
      }
    }
  } else if (diffBottom < 0) {
    let toRemove = -diffBottom;
    for (let i = dividerIndex + 1; i < n && toRemove > 0; i++) {
      if (locked?.[i]) continue;
      const take = Math.min(next[i], toRemove);
      next[i] -= take;
      toRemove -= take;
    }
  }

  return next;
}

/**
 * Nudges a single unlocked ingredient by `delta`, compensating across the nearest unlocked neighbors
 * while preserving non-negative integers, locked layers, and a strict sum of 100.
 */
export function nudgeIngredient(
  values: number[],
  index: number,
  delta: number,
  locked?: boolean[]
): number[] {
  const n = values.length;
  if (index < 0 || index >= n || locked?.[index] || delta === 0) {
    return [...values];
  }

  const intDelta = Math.round(delta);
  if (intDelta === 0) {
    return [...values];
  }

  const neighbors: number[] = [];
  for (let offset = 1; offset < n; offset++) {
    if (index + offset < n && !locked?.[index + offset]) {
      neighbors.push(index + offset);
    }
    if (index - offset >= 0 && !locked?.[index - offset]) {
      neighbors.push(index - offset);
    }
  }

  if (neighbors.length === 0) {
    return [...values];
  }

  let otherLockedSum = 0;
  for (let i = 0; i < n; i++) {
    if (i !== index && locked?.[i]) {
      otherLockedSum += values[i];
    }
  }

  let otherUnlockedSum = 0;
  for (const neighborIdx of neighbors) {
    otherUnlockedSum += values[neighborIdx];
  }

  const maxVal = Math.max(
    0,
    Math.min(100 - otherLockedSum, values[index] + otherUnlockedSum)
  );
  const targetVal = Math.max(0, Math.min(maxVal, values[index] + intDelta));
  const actualDelta = targetVal - values[index];

  if (actualDelta === 0) {
    return [...values];
  }

  const next = [...values];
  next[index] = targetVal;

  if (actualDelta > 0) {
    let remaining = actualDelta;
    for (const neighborIdx of neighbors) {
      if (remaining <= 0) break;
      const take = Math.min(next[neighborIdx], remaining);
      next[neighborIdx] -= take;
      remaining -= take;
    }
  } else {
    next[neighbors[0]] += -actualDelta;
  }

  return next;
}

/**
 * Distributes an integer `targetSum` across `indices` proportionally to their current weights
 * (or evenly if all current weights are zero) using the largest-remainder method so the
 * resulting integers are non-negative and sum strictly to `targetSum`.
 */
function distributeProportionally(
  values: number[],
  indices: number[],
  targetSum: number
): Map<number, number> {
  const result = new Map<number, number>();
  if (indices.length === 0) return result;

  const clampedSum = Math.max(0, Math.round(targetSum));
  const totalWeight = indices.reduce((acc, idx) => acc + Math.max(0, values[idx] ?? 0), 0);

  const exacts = indices.map((idx, pos) => {
    const share =
      totalWeight > 0
        ? (Math.max(0, values[idx] ?? 0) / totalWeight) * clampedSum
        : clampedSum / indices.length;
    const floored = Math.floor(share);
    return {
      idx,
      pos,
      floored,
      frac: share - floored,
    };
  });

  let assigned = exacts.reduce((acc, item) => acc + item.floored, 0);
  let remainder = clampedSum - assigned;

  const byRemainder = [...exacts].sort((a, b) => {
    if (b.frac !== a.frac) return b.frac - a.frac;
    return a.pos - b.pos;
  });

  for (let i = 0; i < byRemainder.length && remainder > 0; i++) {
    byRemainder[i].floored += 1;
    remainder -= 1;
    assigned += 1;
  }

  for (const item of exacts) {
    result.set(item.idx, item.floored);
  }
  return result;
}

/**
 * Sets a single unlocked ingredient to an exact integer percentage (`targetValue`),
 * rebalancing other unlocked ingredients proportionally so the total remains strictly 100.
 *
 * When `preserveIndices` is supplied (e.g., rows the player already typed in this round),
 * untouched unlocked layers absorb the change first before touching preserved layers,
 * making sequential keyboard entry (e.g. 56 -> Tab -> 19 -> Tab -> 13) feel natural.
 */
export function setIngredientPercentage(
  values: number[],
  index: number,
  targetValue: number,
  locked?: boolean[],
  preserveIndices?: ReadonlySet<number>
): number[] {
  const n = values.length;
  if (index < 0 || index >= n || locked?.[index] || !Number.isFinite(targetValue)) {
    return [...values];
  }

  const otherUnlocked: number[] = [];
  let otherLockedSum = 0;
  for (let i = 0; i < n; i++) {
    if (i === index) continue;
    if (locked?.[i]) {
      otherLockedSum += values[i];
    } else {
      otherUnlocked.push(i);
    }
  }

  if (otherUnlocked.length === 0) {
    return [...values];
  }

  const maxAllowed = Math.max(0, 100 - otherLockedSum);
  const clampedTarget = Math.max(0, Math.min(maxAllowed, Math.round(targetValue)));
  if (clampedTarget === values[index]) {
    return [...values];
  }

  const next = [...values];
  next[index] = clampedTarget;

  const remainingForOthers = maxAllowed - clampedTarget;

  // Prefer rebalancing untouched unlocked layers first so prior typed inputs stay put when possible
  const preferredPool = preserveIndices
    ? otherUnlocked.filter((i) => !preserveIndices.has(i))
    : [];
  const preservedPool = preserveIndices
    ? otherUnlocked.filter((i) => preserveIndices.has(i))
    : [];

  if (preferredPool.length > 0 && preservedPool.length > 0) {
    const preservedSum = preservedPool.reduce((acc, i) => acc + next[i], 0);
    if (preservedSum <= remainingForOthers) {
      // Preserved layers fit untouched; distribute all leftover room among untouched layers
      const dist = distributeProportionally(
        values,
        preferredPool,
        remainingForOthers - preservedSum
      );
      for (const [idx, val] of dist) {
        next[idx] = val;
      }
      return next;
    }

    // Overflow: drain untouched layers to 0 and proportionally scale down preserved layers
    for (const idx of preferredPool) {
      next[idx] = 0;
    }
    const dist = distributeProportionally(values, preservedPool, remainingForOthers);
    for (const [idx, val] of dist) {
      next[idx] = val;
    }
    return next;
  }

  const dist = distributeProportionally(values, otherUnlocked, remainingForOthers);
  for (const [idx, val] of dist) {
    next[idx] = val;
  }
  return next;
}

function getShareBar(score: number): string {
  const tone = getScoreTone(score);
  const fillChar =
    tone === 'master'
      ? '🟩'
      : tone === 'close'
        ? '🟨'
        : tone === 'warm'
          ? '🟧'
          : '🟥';
  const filled = score <= 0 ? 0 : Math.max(1, Math.min(5, Math.round(score / 20)));
  return fillChar.repeat(filled) + '⬜'.repeat(5 - filled);
}

/**
 * Formats a Wordle/Farflung-style plain-text clipboard share block for a completed edition.
 */
export function formatShareText(
  editionNumber: number,
  dateKey: string,
  results: RoundResult[],
  puzzles: Puzzle[]
): string {
  const resultById = new Map(results.map((r) => [r.puzzleId, r]));
  const orderedPairs = puzzles.map((puzzle, idx) => ({
    puzzle,
    result: resultById.get(puzzle.id) ?? results[idx],
  }));

  const scoredResults = orderedPairs
    .map((pair) => pair.result)
    .filter((r): r is RoundResult => Boolean(r));

  const totalScore = scoredResults.reduce((sum, r) => sum + r.score, 0);
  const maxScore = (puzzles.length || scoredResults.length || 5) * 100;
  const rank = getRankTier(totalScore, maxScore);

  const rows = orderedPairs
    .filter((pair): pair is { puzzle: Puzzle; result: RoundResult } =>
      Boolean(pair.result)
    )
    .map(({ puzzle, result }) => {
      const bar = getShareBar(result.score);
      const scoreText = String(result.score).padStart(3, ' ');
      return `${bar} ${scoreText} · ${puzzle.title}`;
    });

  return [
    `Concoct #${editionNumber} · ${dateKey}`,
    `Purity: ${totalScore}/${maxScore} · ${rank}`,
    '',
    ...rows,
    '',
    'https://concoctle.org',
  ].join('\n');
}
