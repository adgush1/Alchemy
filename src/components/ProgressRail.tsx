import { Check, FileText } from 'lucide-react';
import { CATEGORY_META, ROUNDS_PER_EDITION } from '../data/puzzles';
import { getScoreTone } from '../lib/scoring';
import type { GameMode, PuzzleCategory, RoundResult } from '../types/game';

export interface ProgressRailProps {
  mode: GameMode;
  currentRound: number;
  results: Record<number, RoundResult>;
  completed: boolean;
  totalScore: number;
  onSelectRound: (roundIndex: number) => void;
  onOpenSummary: () => void;
  practiceCategory: PuzzleCategory | 'all';
  onChangePracticeCategory: (category: PuzzleCategory | 'all') => void;
  practiceScore: number | null;
  practiceCount: number;
}

const PRACTICE_CATEGORIES: Array<PuzzleCategory | 'all'> = [
  'all',
  'food',
  'materials',
  'earth',
  'money',
  'life',
];

function getNodeToneStyle(score: number, isCurrent: boolean): string {
  const tone = getScoreTone(score);
  const ring = isCurrent ? 'ring-2 ring-[var(--cc-copper)] ring-offset-2 ring-offset-[var(--cc-canvas)]' : '';
  if (tone === 'master') {
    return `border-[var(--cc-success)] bg-[var(--cc-success-bg)] text-[var(--cc-success)] ${ring}`;
  }
  if (tone === 'close') {
    return `border-[var(--cc-primary)] bg-[var(--cc-primary)]/12 text-[var(--cc-primary)] ${ring}`;
  }
  if (tone === 'warm') {
    return `border-[var(--cc-warn)] bg-[var(--cc-warn-bg)] text-[var(--cc-warn)] ${ring}`;
  }
  return `border-[var(--cc-danger)] bg-[var(--cc-danger-bg)] text-[var(--cc-danger)] ${ring}`;
}

export function ProgressRail({
  mode,
  currentRound,
  results,
  completed,
  totalScore,
  onSelectRound,
  onOpenSummary,
  practiceCategory,
  onChangePracticeCategory,
  practiceScore,
  practiceCount,
}: ProgressRailProps) {
  if (mode === 'practice') {
    return (
      <section
        aria-label="Practice category filter"
        className="border-b border-[var(--cc-border)] bg-[var(--cc-surface)]/75 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6 sm:py-2.5">
          <div className="no-scrollbar flex min-w-0 max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto pr-4 sm:flex-wrap sm:overflow-visible sm:pr-0">
            {PRACTICE_CATEGORIES.map((cat) => {
              const active = practiceCategory === cat;
              const label = cat === 'all' ? 'All' : CATEGORY_META[cat].label;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onChangePracticeCategory(cat)}
                  aria-pressed={active}
                  className={`ui-press min-h-[34px] shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${
                    active
                      ? 'border-[var(--cc-primary)] bg-[var(--cc-primary)] text-[var(--cc-primary-ink)]'
                      : 'border-[var(--cc-border)] bg-[var(--cc-surface)] text-[var(--cc-ink-secondary)] hover:border-[var(--cc-border-strong)] hover:text-[var(--cc-ink)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-[var(--cc-ink-secondary)]">
            <span className="font-mono-num">
              Specimen #{practiceCount}
            </span>
            {practiceScore !== null && (
              <span className="rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface)] px-2.5 py-1 font-mono-num font-semibold text-[var(--cc-ink)]">
                {practiceScore} / 100
              </span>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Determine the furthest unlocked round index
  let highestRevealed = -1;
  for (let i = 0; i < ROUNDS_PER_EDITION; i++) {
    if (results[i]) highestRevealed = i;
  }
  const furthestPlayable = Math.min(ROUNDS_PER_EDITION - 1, highestRevealed + 1);

  return (
    <section
      aria-label="Edition progress"
      className="border-b border-[var(--cc-border)] bg-[var(--cc-surface)]/75 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr]">
        {/* Left: Specimen counter */}
        <div className="order-1 flex items-center gap-2 text-xs font-medium text-[var(--cc-ink-secondary)] sm:text-sm md:justify-self-start">
          <span>Specimen</span>
          <span className="font-mono-num font-semibold text-[var(--cc-ink)]">
            {currentRound + 1} / {ROUNDS_PER_EDITION}
          </span>
        </div>

        {/* Center: 5 Farflung-inspired rounded-square specimen nodes */}
        <div
          className="order-3 flex w-full items-center justify-center gap-2 md:order-2 md:w-auto md:justify-self-center"
          role="group"
          aria-label="Specimens in this edition"
        >
          {Array.from({ length: ROUNDS_PER_EDITION }, (_, idx) => {
            const result = results[idx];
            const isCurrent = idx === currentRound;
            const isPlayable = Boolean(result) || idx <= furthestPlayable;

            let nodeClass =
              'border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/75 text-[var(--cc-ink-secondary)] opacity-65 cursor-not-allowed';

            if (result) {
              nodeClass = getNodeToneStyle(result.score, isCurrent);
            } else if (isCurrent) {
              nodeClass =
                'border-[var(--cc-copper)] bg-[var(--cc-copper-soft)] text-[var(--cc-ink)] ring-2 ring-[var(--cc-copper)]/35';
            } else if (isPlayable) {
              nodeClass =
                'border-[var(--cc-border-strong)] bg-[var(--cc-surface)] text-[var(--cc-ink)] hover:border-[var(--cc-copper)]';
            }

            const statusText = result
              ? `Specimen ${idx + 1}: ${result.score} out of 100`
              : isCurrent
                ? `Specimen ${idx + 1}: current`
                : isPlayable
                  ? `Specimen ${idx + 1}: ready`
                  : `Specimen ${idx + 1}: locked`;

            return (
              <button
                key={idx}
                type="button"
                disabled={!isPlayable}
                onClick={() => onSelectRound(idx)}
                aria-label={statusText}
                aria-current={isCurrent ? 'step' : undefined}
                title={statusText}
                className={`ui-press hit-target-44 relative inline-flex h-9 w-9 items-center justify-center rounded-[10px] border font-mono-num text-xs font-semibold sm:h-10 sm:w-10 ${nodeClass}`}
              >
                {result ? (
                  <span className="flex flex-col items-center leading-none">
                    <span className="text-[11px] font-semibold">{result.score}</span>
                  </span>
                ) : (
                  <span>{idx + 1}</span>
                )}
                {result && result.score >= 90 && (
                  <Check
                    className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-[var(--cc-success)] p-0.5 text-[var(--cc-primary-ink)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Cumulative Purity & optional Report trigger */}
        <div className="order-2 flex items-center gap-2.5 md:order-3 md:justify-self-end">
          <div className="flex items-baseline gap-1.5 text-xs sm:text-sm">
            <span className="text-[var(--cc-ink-secondary)]">Purity</span>
            <span className="font-mono-num font-semibold text-[var(--cc-ink)]">
              {totalScore}
            </span>
            <span className="font-mono-num text-xs text-[var(--cc-ink-secondary)]">
              / {ROUNDS_PER_EDITION * 100}
            </span>
          </div>

          {completed && (
            <button
              type="button"
              onClick={onOpenSummary}
              className="ui-press inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--cc-primary)] bg-[var(--cc-primary)]/10 px-3 py-1 text-xs font-semibold text-[var(--cc-primary)] hover:bg-[var(--cc-primary)]/18"
            >
              <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Report</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
