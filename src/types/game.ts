export type PuzzleCategory =
  | 'food'
  | 'materials'
  | 'earth'
  | 'money'
  | 'life';

export type LayerColorToken =
  | 'ochre'
  | 'cobalt'
  | 'verdigris'
  | 'cinnabar'
  | 'plum'
  | 'amber'
  | 'slate';

export type LayerPattern =
  | 'solid'
  | 'dots'
  | 'stripes'
  | 'stipple'
  | 'crosshatch';

export type SpecimenIllustrationId =
  | 'house-budget'
  | 'burger'
  | 'clock-day'
  | 'car'
  | 'earth-globe'
  | 'sneaker'
  | 'nutella-jar'
  | 'lightbulb'
  | 'trash-bin'
  | 'water-drop'
  | 'coffee-cup'
  | 'pizza-slice'
  | 'hourglass'
  | 'gold-ring'
  | 'people-globe'
  | 'avocado'
  | 'oreo-cookie'
  | 'egg'
  | 'watermelon'
  | 'banana'
  | 'soda-can'
  | 'fries'
  | 'chocolate-bar'
  | 'peanut-jar'
  | 'ticket'
  | 'airplane'
  | 'wedding-rings'
  | 'tax-ledger'
  | 'smartphone'
  | 'dollar-bill'
  | 'jeans'
  | 'golf-ball'
  | 'wine-bottle'
  | 'book'
  | 'headphone'
  | 'laptop'
  | 'sleep-moon'
  | 'tree-leaf'
  | 'honey-jar'
  | 'milk-carton';

export interface Ingredient {
  id: string;
  name: string;
  /** Brief plain-English clarifier */
  descriptor: string;
  /** Exact integer percentage; all ingredients in a puzzle must sum to 100 */
  percentage: number;
  color: LayerColorToken;
  pattern: LayerPattern;
}

export interface Puzzle {
  id: string;
  title: string;
  /** Conversational 1-line prompt framing the physical/everyday question */
  prompt: string;
  /** Short measurement basis shown in specimen header (e.g., "By weight", "By price") */
  basis: string;
  category: PuzzleCategory;
  /** Editorial vector illustration identifier */
  illustration: SpecimenIllustrationId;
  /** 3 or 4 ingredients summing strictly to 100 */
  ingredients: Ingredient[];
  /** Surprising 1-2 sentence factual note revealed after submitting */
  labNote: string;
  /** Concise factual citation */
  source: string;
}

export type RankTier =
  | 'Master Alchemist'
  | 'Apothecary'
  | 'Apprentice'
  | 'Tinkerer'
  | 'Volatile Mix';

export interface RoundResult {
  puzzleId: string;
  /** Player's guessed integer percentages matching puzzle.ingredients order */
  guess: number[];
  /** Exact actual integer percentages matching puzzle.ingredients order */
  actual: number[];
  /** Purity score 0..100 */
  score: number;
  revealedAt: string;
}

export interface DailyProgress {
  editionNumber: number;
  dateKey: string;
  currentRound: number;
  /** Draft guesses per round (0..4) before reveal */
  draftGuesses: Record<number, number[]>;
  /** Locked ingredient indices per round */
  lockedLayers: Record<number, boolean[]>;
  /** Completed round results keyed by round index 0..4 */
  results: Record<number, RoundResult>;
  completed: boolean;
  totalScore: number;
}

export interface PlayerStats {
  editionsPlayed: number;
  editionsCompleted: number;
  currentStreak: number;
  maxStreak: number;
  lastCompletedDateKey: string | null;
  totalPurityPoints: number;
  /** Distribution buckets: 0-199, 200-299, 300-399, 400-449, 450-500 */
  distribution: [number, number, number, number, number];
}

export type GameMode = 'daily' | 'archive' | 'practice';
export type ThemeMode = 'light' | 'dark';
