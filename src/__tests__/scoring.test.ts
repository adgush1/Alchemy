import { describe, expect, it } from 'vitest';
import { getDailyEdition } from '../data/puzzles';
import {
  calculatePurityScore,
  createInitialGuess,
  formatShareText,
  getRankTier,
  getScoreTone,
  nudgeIngredient,
  redistributeLayers,
  setIngredientPercentage,
} from '../lib/scoring';
import {
  loadArchiveProgress,
  loadCompletedEditions,
  loadDailyProgress,
  loadMuted,
  loadOnboardingDone,
  loadStats,
  loadTheme,
  recordEditionCompletion,
  saveArchiveProgress,
  saveDailyProgress,
  saveMuted,
  saveOnboardingDone,
  saveTheme,
} from '../lib/storage';
import type { RoundResult } from '../types/game';

describe('calculatePurityScore', () => {
  it('returns 100 for an exact match and 0 for completely disjoint guesses', () => {
    expect(calculatePurityScore([56, 19, 13, 12], [56, 19, 13, 12])).toBe(100);
    expect(calculatePurityScore([100, 0, 0], [0, 100, 0])).toBe(0);
  });

  it('computes exact L1-based purity score', () => {
    // |50-56| + |25-19| + |13-13| + |12-12| = 6 + 6 = 12 => 100 - 6 = 94
    expect(calculatePurityScore([50, 25, 13, 12], [56, 19, 13, 12])).toBe(94);
    // |25-71| + |50-21| + |25-8| = 46 + 29 + 17 = 92 => 100 - 46 = 54
    expect(calculatePurityScore([25, 50, 25], [71, 21, 8])).toBe(54);
  });
});

describe('getRankTier and getScoreTone', () => {
  it('maps edition percentages to rank tiers accurately', () => {
    expect(getRankTier(450, 500)).toBe('Master Alchemist');
    expect(getRankTier(500, 500)).toBe('Master Alchemist');
    expect(getRankTier(390, 500)).toBe('Apothecary');
    expect(getRankTier(449, 500)).toBe('Apothecary');
    expect(getRankTier(320, 500)).toBe('Apprentice');
    expect(getRankTier(225, 500)).toBe('Tinkerer');
    expect(getRankTier(224, 500)).toBe('Volatile Mix');
    expect(getRankTier(90, 100)).toBe('Master Alchemist');
    expect(getRankTier(10, 0)).toBe('Volatile Mix');
  });

  it('maps round scores to feedback tones', () => {
    expect(getScoreTone(90)).toBe('master');
    expect(getScoreTone(89)).toBe('close');
    expect(getScoreTone(75)).toBe('close');
    expect(getScoreTone(74)).toBe('warm');
    expect(getScoreTone(55)).toBe('warm');
    expect(getScoreTone(54)).toBe('off');
  });
});

describe('createInitialGuess', () => {
  it('creates balanced integer guesses summing to 100', () => {
    expect(createInitialGuess(3)).toEqual([34, 33, 33]);
    expect(createInitialGuess(4)).toEqual([25, 25, 25, 25]);
    expect(createInitialGuess(0)).toEqual([]);
    for (const count of [2, 3, 4, 5, 7]) {
      const g = createInitialGuess(count);
      expect(g).toHaveLength(count);
      expect(g.reduce((a, b) => a + b, 0)).toBe(100);
      expect(g.every((v) => Number.isInteger(v) && v >= 0)).toBe(true);
    }
  });
});

describe('redistributeLayers', () => {
  it('cascades adjustments upward on top side and downward on bottom side', () => {
    const start = [25, 25, 25, 25];
    const step1 = redistributeLayers(start, 1, 85);
    expect(step1).toEqual([25, 60, 0, 15]);
    expect(step1.reduce((a, b) => a + b, 0)).toBe(100);

    const step2 = redistributeLayers(step1, 1, 15);
    expect(step2).toEqual([15, 0, 70, 15]);
    expect(step2.reduce((a, b) => a + b, 0)).toBe(100);
  });

  it('respects locked layers and clamps cumulative target', () => {
    const values = [30, 20, 25, 25];
    const locked = [false, true, false, true];

    // minTop = 20, maxTop = 100 - 25 = 75
    expect(redistributeLayers(values, 1, 10, locked)).toEqual([0, 20, 55, 25]);
    expect(redistributeLayers(values, 1, 90, locked)).toEqual([55, 20, 0, 25]);
  });

  it('returns values unchanged when an entire side is locked', () => {
    const values = [40, 30, 30];
    expect(redistributeLayers(values, 0, 60, [true, false, false])).toEqual(
      values
    );
    expect(redistributeLayers(values, 1, 50, [false, false, true])).toEqual(
      values
    );
  });

  it('preserves integer non-negative sum === 100 across many combinations', () => {
    const base = [20, 30, 15, 35];
    const locks = [false, true, false, false];
    for (let d = 0; d < 3; d++) {
      for (let target = -10; target <= 110; target += 7) {
        const res = redistributeLayers(base, d, target, locks);
        expect(res.reduce((a, b) => a + b, 0)).toBe(100);
        expect(res.every((v) => Number.isInteger(v) && v >= 0)).toBe(true);
        expect(res[1]).toBe(30);
      }
    }
  });
});

describe('nudgeIngredient', () => {
  it('nudges an ingredient and compensates from nearest unlocked neighbors', () => {
    expect(nudgeIngredient([25, 25, 25, 25], 1, 5)).toEqual([25, 30, 20, 25]);
    expect(nudgeIngredient([25, 25, 25, 25], 1, -5)).toEqual([25, 20, 30, 25]);

    // Cascades when nearest neighbor (index+1) only has 3 remaining, then takes from index-1
    expect(nudgeIngredient([20, 30, 3, 47], 1, 10)).toEqual([13, 40, 0, 47]);
  });

  it('respects locks and clamps bounds cleanly', () => {
    expect(
      nudgeIngredient([40, 30, 30], 1, 5, [false, true, false])
    ).toEqual([40, 30, 30]);

    // Other unlocked layers can only supply up to 40
    expect(
      nudgeIngredient([40, 30, 30], 0, 50, [false, true, false])
    ).toEqual([70, 30, 0]);

    // All other layers locked -> cannot change
    expect(
      nudgeIngredient([40, 30, 30], 0, 5, [false, true, true])
    ).toEqual([40, 30, 30]);
  });
});

describe('setIngredientPercentage', () => {
  it('sets an exact integer percentage and rebalances unlocked layers proportionally to sum to 100', () => {
    const res = setIngredientPercentage([25, 25, 25, 25], 0, 55);
    expect(res).toEqual([55, 15, 15, 15]);
    expect(res.reduce((a, b) => a + b, 0)).toBe(100);
  });

  it('preserves previously typed unlocked layers while untouched layers can absorb the remainder', () => {
    const step1 = setIngredientPercentage([25, 25, 25, 25], 0, 56, undefined, new Set());
    expect(step1).toEqual([56, 15, 15, 14]);

    const step2 = setIngredientPercentage(step1, 1, 19, undefined, new Set([0]));
    expect(step2[0]).toBe(56);
    expect(step2[1]).toBe(19);
    expect(step2.reduce((a, b) => a + b, 0)).toBe(100);

    const step3 = setIngredientPercentage(step2, 2, 13, undefined, new Set([0, 1]));
    expect(step3).toEqual([56, 19, 13, 12]);
  });

  it('scales down preserved layers cleanly when a new value overflows remaining room', () => {
    const res = setIngredientPercentage([50, 30, 10, 10], 2, 60, undefined, new Set([0, 1]));
    expect(res[2]).toBe(60);
    expect(res[3]).toBe(0);
    expect(res.reduce((a, b) => a + b, 0)).toBe(100);
    expect(res.every((v) => Number.isInteger(v) && v >= 0)).toBe(true);
  });

  it('respects locked layers and clamps bounds cleanly', () => {
    expect(
      setIngredientPercentage([40, 30, 30], 1, 50, [false, true, false])
    ).toEqual([40, 30, 30]);

    // Locked index 1 holds 30, so index 0 can reach at most 70
    expect(
      setIngredientPercentage([40, 30, 30], 0, 95, [false, true, false])
    ).toEqual([70, 30, 0]);

    // Negative clamps to 0
    expect(
      setIngredientPercentage([40, 30, 30], 0, -10, [false, true, false])
    ).toEqual([0, 30, 70]);
  });
});

describe('formatShareText', () => {
  it('produces a readable share summary with unicode squares', () => {
    const daily = getDailyEdition('2026-12-01');
    const results: RoundResult[] = daily.puzzles.map((p, idx) => ({
      puzzleId: p.id,
      guess: p.ingredients.map((i) => i.percentage),
      actual: p.ingredients.map((i) => i.percentage),
      score: idx === 0 ? 100 : 80,
      revealedAt: '2026-12-01T12:00:00.000Z',
    }));

    const text = formatShareText(
      daily.editionNumber,
      daily.dateKey,
      results,
      daily.puzzles
    );
    expect(text).toContain('Concoct #1 · 2026-12-01');
    expect(text).toContain('Purity: 420/500 · Apothecary');
    expect(text).toContain('🟩🟩🟩🟩🟩 100 · Nutella');
    expect(text).toContain('🟨🟨🟨🟨⬜  80 · 14-Karat Yellow Gold');
    expect(text).toContain('https://concoctle.org');
  });
});

describe('storage (SSR safe & localStorage persistence)', () => {
  it('handles missing localStorage safely in Node SSR environment', () => {
    const daily = getDailyEdition('2026-12-01');
    const progress = loadDailyProgress(
      daily.dateKey,
      daily.editionNumber,
      daily.puzzles
    );
    expect(progress.editionNumber).toBe(1);
    expect(progress.currentRound).toBe(0);
    expect(progress.draftGuesses[0]).toEqual([25, 25, 25, 25]);
    expect(loadTheme()).toBe('light');
    expect(loadMuted()).toBe(false);
    expect(loadOnboardingDone()).toBe(false);
    expect(loadStats().editionsCompleted).toBe(0);
    expect(loadCompletedEditions()).toEqual({});
  });

  it('persists progress, theme, mute, and streaks when localStorage is present', () => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      get length() {
        return store.size;
      },
    } satisfies Storage;

    Object.defineProperty(globalThis, 'localStorage', {
      value: mockStorage,
      configurable: true,
    });

    try {
      const daily = getDailyEdition('2026-12-01');
      const progress = loadDailyProgress(
        daily.dateKey,
        daily.editionNumber,
        daily.puzzles
      );
      progress.currentRound = 2;
      saveDailyProgress(progress);

      const reloaded = loadDailyProgress(
        daily.dateKey,
        daily.editionNumber,
        daily.puzzles
      );
      expect(reloaded.currentRound).toBe(2);

      const archive = loadArchiveProgress(2, daily.puzzles);
      archive.completed = true;
      saveArchiveProgress(archive);
      expect(loadArchiveProgress(2, daily.puzzles).completed).toBe(true);

      saveTheme('dark');
      expect(loadTheme()).toBe('dark');
      saveMuted(true);
      expect(loadMuted()).toBe(true);
      saveOnboardingDone(true);
      expect(loadOnboardingDone()).toBe(true);

      const s1 = recordEditionCompletion('2026-12-01', 1, 430, true);
      expect(s1.currentStreak).toBe(1);
      expect(s1.editionsCompleted).toBe(1);

      const s2 = recordEditionCompletion('2026-12-02', 2, 460, true);
      expect(s2.currentStreak).toBe(2);
      expect(s2.maxStreak).toBe(2);
      expect(s2.distribution).toEqual([0, 0, 0, 1, 1]);

      // Verify 1-arg storage overloads and (editionNumber, dateKey) overload
      expect(loadDailyProgress('2099-01-01')).toBeNull();
      expect(loadArchiveProgress(99)).toBeNull();
      expect(loadDailyProgress('2026-12-01')?.currentRound).toBe(2);
      expect(loadArchiveProgress(2)?.completed).toBe(true);
      const s3 = recordEditionCompletion(3, '2026-12-03', 480, true);
      expect(s3.currentStreak).toBe(3);
    } finally {
      Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });
});
