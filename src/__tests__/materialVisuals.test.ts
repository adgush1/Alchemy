import { describe, expect, it } from 'vitest';
import { PUZZLES } from '../data/puzzles';
import {
  MATERIAL_PRESETS,
  resolvePuzzleVisuals,
} from '../lib/materialVisuals';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('materialVisuals WCAG contrast & puzzle coverage', () => {
  it('ensures every material preset passes WCAG AA (>= 4.5:1) in both themes', () => {
    for (const preset of Object.values(MATERIAL_PRESETS)) {
      expect(
        contrastRatio(preset.fillLight, preset.inkLight),
        `${preset.id} light top`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(preset.fillBottomLight, preset.inkLight),
        `${preset.id} light bottom`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(preset.fillDark, preset.inkDark),
        `${preset.id} dark top`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(preset.fillBottomDark, preset.inkDark),
        `${preset.id} dark bottom`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('assigns distinct realistic visuals to all ingredients across all 60 puzzles', () => {
    for (const theme of ['light', 'dark'] as const) {
      for (const puzzle of PUZZLES) {
        const visuals = resolvePuzzleVisuals(puzzle.ingredients, theme);
        expect(visuals).toHaveLength(puzzle.ingredients.length);
        const uniquePresets = new Set(visuals.map((v) => v.presetId));
        const uniqueFills = new Set(visuals.map((v) => v.fill));
        expect(uniquePresets.size, `${puzzle.id} presets`).toBe(
          puzzle.ingredients.length,
        );
        expect(uniqueFills.size, `${puzzle.id} fills`).toBe(
          puzzle.ingredients.length,
        );
      }
    }
  });

  it('maps iconic specimens to realistic materials', () => {
    const oreo = PUZZLES.find((p) => p.title === 'Oreo Cookie');
    expect(oreo).toBeDefined();
    const oreoVisuals = resolvePuzzleVisuals(oreo!.ingredients, 'light');
    expect(oreoVisuals[0].presetId).toBe('sugar-crystal');
    expect(oreoVisuals[1].presetId).toBe('cocoa-dark');
    expect(oreoVisuals[2].presetId).toBe('golden-oil');

    const gold = PUZZLES.find((p) => p.title === '14-Karat Yellow Gold');
    expect(gold).toBeDefined();
    const goldVisuals = resolvePuzzleVisuals(gold!.ingredients, 'light');
    expect(goldVisuals.map((v) => v.presetId)).toEqual([
      'pure-gold',
      'silver-metal',
      'copper-metal',
    ]);

    const sneakers = PUZZLES.find((p) => p.title === 'A $100 Pair of Sneakers');
    expect(sneakers).toBeDefined();
    const sneakerVisuals = resolvePuzzleVisuals(sneakers!.ingredients, 'light');
    expect(sneakerVisuals.map((v) => v.presetId)).toEqual([
      'cash-green',
      'berry-plum',
      'coral-plastic',
      'ocean-deep',
    ]);

    const burger = PUZZLES.find((p) => p.title === 'Big Mac Burger');
    expect(burger).toBeDefined();
    const burgerVisuals = resolvePuzzleVisuals(burger!.ingredients, 'light');
    expect(burgerVisuals.map((v) => v.presetId)).toEqual([
      'roasted-beef',
      'toasted-bun',
      'leaf-green',
      'cheese-gold',
    ]);

    const trashBin = PUZZLES.find((p) => p.id === 'ed11-trash-bin');
    expect(trashBin).toBeDefined();
    const trashBinVisuals = resolvePuzzleVisuals(trashBin!.ingredients, 'light');
    expect(trashBinVisuals.map((v) => v.presetId)).toEqual([
      'denim-twill',
      'leaf-green',
      'coral-plastic',
      'cedar-wood',
    ]);
  });
});
