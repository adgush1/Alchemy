import { describe, expect, it } from 'vitest';
import {
  CATEGORY_META,
  EPOCH_DATE_KEY,
  PUZZLES,
  ROUNDS_PER_EDITION,
  TOTAL_EDITIONS,
  getDailyEdition,
  getDateKeyForEdition,
  getEditionByNumber,
  getEditionNumberForDate,
  getLocalDateKey,
  getMsUntilNextDaily,
  getPracticePuzzles,
  getReleasedEditionCount,
} from '../data/puzzles';
import type {
  LayerColorToken,
  LayerPattern,
  PuzzleCategory,
  SpecimenIllustrationId,
} from '../types/game';

const ALL_CATEGORIES: PuzzleCategory[] = [
  'food',
  'materials',
  'earth',
  'money',
  'life',
];

const VALID_COLORS = new Set<LayerColorToken>([
  'ochre',
  'cobalt',
  'verdigris',
  'cinnabar',
  'plum',
  'amber',
  'slate',
]);

const VALID_PATTERNS = new Set<LayerPattern>([
  'solid',
  'dots',
  'stripes',
  'stipple',
  'crosshatch',
]);

const VALID_ILLUSTRATIONS = new Set<SpecimenIllustrationId>([
  'house-budget',
  'burger',
  'clock-day',
  'car',
  'earth-globe',
  'sneaker',
  'nutella-jar',
  'lightbulb',
  'trash-bin',
  'water-drop',
  'coffee-cup',
  'pizza-slice',
  'hourglass',
  'gold-ring',
  'people-globe',
  'avocado',
  'oreo-cookie',
  'egg',
  'watermelon',
  'banana',
  'soda-can',
  'fries',
  'chocolate-bar',
  'peanut-jar',
  'ticket',
  'airplane',
  'wedding-rings',
  'tax-ledger',
  'smartphone',
  'dollar-bill',
  'jeans',
  'golf-ball',
  'wine-bottle',
  'book',
  'headphone',
  'laptop',
  'sleep-moon',
  'tree-leaf',
  'honey-jar',
  'milk-carton',
]);

describe('PUZZLES dataset integrity', () => {
  it('exports expected constants and category metadata', () => {
    expect(TOTAL_EDITIONS).toBe(62);
    expect(ROUNDS_PER_EDITION).toBe(5);
    expect(EPOCH_DATE_KEY).toBe('2026-12-11');

    for (const cat of ALL_CATEGORIES) {
      expect(CATEGORY_META[cat].label.length).toBeGreaterThan(0);
      expect(CATEGORY_META[cat].shortLabel.length).toBeGreaterThan(0);
    }
  });

  it('contains 310 unique puzzles (62 per category)', () => {
    expect(PUZZLES).toHaveLength(310);

    const ids = new Set(PUZZLES.map((p) => p.id));
    expect(ids.size).toBe(310);

    for (const cat of ALL_CATEGORIES) {
      const count = PUZZLES.filter((p) => p.category === cat).length;
      expect(count).toBe(62);
    }
  });

  it('validates integer percentages summing strictly to 100 and >= 2 each', () => {
    for (const puzzle of PUZZLES) {
      expect(puzzle.title.trim().length).toBeGreaterThan(0);
      expect(puzzle.prompt.trim().length, `Puzzle ${puzzle.id} prompt`).toBeGreaterThan(0);
      expect(puzzle.basis.trim().length).toBeGreaterThan(0);
      expect(
        VALID_ILLUSTRATIONS.has(puzzle.illustration),
        `Puzzle ${puzzle.id} illustration ${puzzle.illustration}`
      ).toBe(true);
      expect(puzzle.labNote.trim().length).toBeGreaterThan(0);
      expect(puzzle.source.trim().length).toBeGreaterThan(0);

      expect(puzzle.ingredients.length).toBeGreaterThanOrEqual(3);
      expect(puzzle.ingredients.length).toBeLessThanOrEqual(4);

      const sum = puzzle.ingredients.reduce(
        (acc, ing) => acc + ing.percentage,
        0
      );
      expect(sum, `Puzzle ${puzzle.id} sum`).toBe(100);

      for (const ing of puzzle.ingredients) {
        expect(Number.isInteger(ing.percentage)).toBe(true);
        expect(ing.percentage, `${puzzle.id}:${ing.id}`).toBeGreaterThanOrEqual(
          2
        );
        expect(ing.name.trim().length).toBeGreaterThan(0);
        expect(ing.descriptor.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('assigns unique colors, patterns, and ingredient IDs within each puzzle', () => {
    for (const puzzle of PUZZLES) {
      const ids = new Set<string>();
      const colors = new Set<LayerColorToken>();
      const patterns = new Set<LayerPattern>();

      for (const ing of puzzle.ingredients) {
        expect(VALID_COLORS.has(ing.color)).toBe(true);
        expect(VALID_PATTERNS.has(ing.pattern)).toBe(true);
        ids.add(ing.id);
        colors.add(ing.color);
        patterns.add(ing.pattern);
      }

      expect(ids.size).toBe(puzzle.ingredients.length);
      expect(colors.size).toBe(puzzle.ingredients.length);
      expect(patterns.size).toBe(puzzle.ingredients.length);
    }
  });

  it('has 62 balanced editions with one puzzle from each category', () => {
    for (let ed = 1; ed <= TOTAL_EDITIONS; ed++) {
      const edition = getEditionByNumber(ed);
      expect(edition).toHaveLength(ROUNDS_PER_EDITION);
      const cats = new Set(edition.map((p) => p.category));
      expect(cats.size).toBe(5);
      for (const cat of ALL_CATEGORIES) {
        expect(cats.has(cat)).toBe(true);
      }
    }
  });

  it('distributes the highest-percentage ingredient randomly across layer positions', () => {
    const maxIndexCounts = [0, 0, 0, 0];
    for (const puzzle of PUZZLES) {
      let maxIdx = 0;
      for (let i = 1; i < puzzle.ingredients.length; i++) {
        if (puzzle.ingredients[i].percentage > puzzle.ingredients[maxIdx].percentage) {
          maxIdx = i;
        }
      }
      maxIndexCounts[maxIdx] += 1;
    }
    // Highest layer should NOT always be index 0; every position 0..3 should appear
    expect(maxIndexCounts[0]).toBeLessThan(PUZZLES.length * 0.4);
    expect(maxIndexCounts[1]).toBeGreaterThan(5);
    expect(maxIndexCounts[2]).toBeGreaterThan(5);
    expect(maxIndexCounts[3]).toBeGreaterThan(5);
  });
});

describe('Date and Edition helpers', () => {
  it('formats local date keys as YYYY-MM-DD', () => {
    const sample = new Date(2026, 11, 5, 14, 30, 0);
    expect(getLocalDateKey(sample)).toBe('2026-12-05');
  });

  it('maps epoch and future dates to 1-based edition numbers', () => {
    expect(getEditionNumberForDate('2026-12-11')).toBe(1);
    expect(getEditionNumberForDate('2026-12-12')).toBe(2);
    expect(getEditionNumberForDate('2026-12-22')).toBe(12);
    expect(getEditionNumberForDate('2026-12-23')).toBe(13);
    expect(getEditionNumberForDate('2027-02-10')).toBe(62);
    expect(getEditionNumberForDate('2027-02-11')).toBe(63);
    expect(getEditionNumberForDate('2026-12-01')).toBe(1);
    expect(getDateKeyForEdition(1)).toBe('2026-12-11');
    expect(getDateKeyForEdition(2)).toBe('2026-12-12');
    expect(getDateKeyForEdition(13)).toBe('2026-12-23');
    expect(getDateKeyForEdition(62)).toBe('2027-02-10');
    expect(getReleasedEditionCount('2026-12-22')).toBe(12);
    expect(getReleasedEditionCount('2026-12-23')).toBe(13);
    expect(getReleasedEditionCount('2027-03-01')).toBe(62);
  });

  it('wraps edition numbers cleanly across TOTAL_EDITIONS', () => {
    expect(getEditionByNumber(63).map((p) => p.id)).toEqual(
      getEditionByNumber(1).map((p) => p.id)
    );
    expect(getEditionByNumber(124).map((p) => p.id)).toEqual(
      getEditionByNumber(62).map((p) => p.id)
    );
    expect(getEditionByNumber(0).map((p) => p.id)).toEqual(
      getEditionByNumber(1).map((p) => p.id)
    );
  });

  it('returns daily edition bundle matching dateKey and auto-releases day 13+', () => {
    const daily1 = getDailyEdition('2026-12-11');
    expect(daily1.dateKey).toBe('2026-12-11');
    expect(daily1.editionNumber).toBe(1);
    expect(daily1.puzzles).toHaveLength(5);
    expect(daily1.puzzles[0].title).toBe('Nutella');

    const daily13 = getDailyEdition('2026-12-23');
    expect(daily13.editionNumber).toBe(13);
    expect(daily13.puzzles).toHaveLength(5);
    expect(daily13.puzzles[0].id).toBe('ed13-snickers-bar');

    const daily62 = getDailyEdition('2027-02-10');
    expect(daily62.editionNumber).toBe(62);
    expect(daily62.puzzles).toHaveLength(5);
    expect(daily62.puzzles[0].id).toBe('ed62-chocolate-chip-cookie');
  });

  it('filters practice puzzles by category and respects maxEditionNumber gating', () => {
    expect(getPracticePuzzles()).toHaveLength(310);
    expect(getPracticePuzzles('all')).toHaveLength(310);
    expect(getPracticePuzzles('all', 12)).toHaveLength(60);
    expect(getPracticePuzzles('food', 12)).toHaveLength(12);
    expect(getPracticePuzzles('food', 13)).toHaveLength(13);
    for (const cat of ALL_CATEGORIES) {
      const filtered = getPracticePuzzles(cat);
      expect(filtered).toHaveLength(62);
      expect(filtered.every((p) => p.category === cat)).toBe(true);
    }
  });

  it('computes milliseconds until next local midnight', () => {
    const noon = new Date(2026, 11, 1, 12, 0, 0, 0);
    expect(getMsUntilNextDaily(noon)).toBe(12 * 60 * 60 * 1000);

    const almostMidnight = new Date(2026, 11, 1, 23, 59, 59, 500);
    expect(getMsUntilNextDaily(almostMidnight)).toBe(500);
  });
});
