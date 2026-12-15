import { ArrowLeft, Check, FileText } from 'lucide-react';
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
  onReturnToDaily?: () => void;
  practiceCategory: PuzzleCategory | 'all';
  onChangePracticeCategory: (category: PuzzleCategory | 'all') => void;
  practiceScore: number | null;
  practiceCount: number;
  practiceAvgScore?: number | null;
}

const PRACTICE_CATEGORIES: Array<PuzzleCategory | 'all'> = [
  'all',
  'food',
  'materials',
  'earth',
  'money',
  'life',
];

function getNodeBarColor(score: number): string {
  const tone = getScoreTone(score);
  if (tone === 'master') return 'var(--cc-success)';
  if (tone === 'close') return 'var(--cc-primary)';
  if (tone === 'warm') return 'var(--cc-warn)';
  return 'var(--cc-danger)';
}

function getNodeToneStyle(score: number, isCurrent: boolean): string {
  const tone = getScoreTone(score);
  const ring = isCurrent ? 'ring-2 ring-[var(--cc-copper)] ring-offset-2 ring-offset-[var(--cc-canvas)]' : '';
  if (tone === 'master') {
    return `border-[var(--cc-success)]/70 bg-[var(--cc-success-bg)] text-[var(--cc-success)] ${ring}`;
  }
  if (tone === 'close') {
    return `border-[var(--cc-primary)]/70 bg-[var(--cc-primary)]/12 text-[var(--cc-primary)] ${ring}`;
  }
  if (tone === 'warm') {
    return `border-[var(--cc-warn)]/70 bg-[var(--cc-warn-bg)] text-[var(--cc-warn)] ${ring}`;
  }
  return `border-[var(--cc-danger)]/65 bg-[var(--cc-danger-bg)] text-[var(--cc-danger)] ${ring}`;
}

export function ProgressRail({
  mode,
  currentRound,
  results,
  completed,
  totalScore,
  onSelectRound,
  onOpenSummary,
  onReturnToDaily,
  practiceCategory,
  onChangePracticeCategory,
  practiceScore,
  practiceCount,
  practiceAvgScore = null,
}: ProgressRailProps) {
  if (mode === 'practice') {
    return (
      <section
        aria-label="Practice category filter"
        className="border-b border-[var(--cc-border)] bg-[var(--cc-surface)]/75 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-1.5 sm:px-6 sm:py-2">
          <div className="no-scrollbar flex min-w-0 max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto pr-2 sm:flex-wrap sm:overflow-visible sm:pr-0">
            {onReturnToDaily && (
              <button
                type="button"
                onClick={onReturnToDaily}
                className="ui-press inline-flex min-h-[30px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--cc-border-strong)] bg-[var(--cc-surface-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--cc-ink)] hover:border-[var(--cc-copper)] hover:text-[var(--cc-copper-ink)]"
              >
                <ArrowLeft className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>Daily</span>
              </button>
            )}
            {PRACTICE_CATEGORIES.map((cat) => {
              const active = practiceCategory === cat;
              const label = cat === 'all' ? 'All' : CATEGORY_META[cat].label;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onChangePracticeCategory(cat)}
                  aria-pressed={active}
                  className={`ui-press min-h-[30px] shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${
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

          <div className="flex items-center gap-2.5 text-xs text-[var(--cc-ink-secondary)]">
            <span className="font-mono-num">
              #{practiceCount}
            </span>
            {practiceAvgScore !== null && (
              <span className="font-mono-num text-[11px] text-[var(--cc-muted)]">
                Avg {practiceAvgScore}
              </span>
            )}
            {practiceScore !== null && (
              <span className="rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface)] px-2 py-0.5 font-mono-num font-semibold text-[var(--cc-ink)]">
                {practiceScore}/100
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
      className="border-b border-[var(--cc-border)] bg-[var(--cc-surface)]/78 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-1.5 sm:px-6 sm:py-2 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-4">
        {/* Left: Specimen counter + return to Daily when in Archive */}
        <div className="hidden items-center gap-2.5 text-xs font-medium text-[var(--cc-ink-secondary)] md:flex md:justify-self-start md:text-sm">
          {mode === 'archive' && onReturnToDaily && (
            <button
              type="button"
              onClick={onReturnToDaily}
              className="ui-press inline-flex min-h-[28px] items-center gap-1 rounded-full border border-[var(--cc-border-strong)] bg-[var(--cc-surface-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--cc-ink)] hover:border-[var(--cc-copper)] hover:text-[var(--cc-copper-ink)]"
            >
              <ArrowLeft className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Today&apos;s Daily</span>
            </button>
          )}
          <div className="flex items-center gap-1.5">
            <span>Specimen</span>
            <span className="font-mono-num font-semibold text-[var(--cc-ink)]">
              {currentRound + 1} / {ROUNDS_PER_EDITION}
            </span>
          </div>
        </div>

        {/* Center / Mobile-Left: 5 tactile rounded-square specimen nodes */}
        <div
          className="flex items-center gap-1.5 sm:gap-2 md:justify-self-center"
          role="group"
          aria-label="Specimens in this edition"
        >
          {Array.from({ length: ROUNDS_PER_EDITION }, (_, idx) => {
            const result = results[idx];
            const isCurrent = idx === currentRound;
            const isPlayable = Boolean(result) || idx <= furthestPlayable;

            let nodeClass =
              'border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/75 text-[var(--cc-muted)] opacity-65 cursor-not-allowed';

            if (result) {
              nodeClass = getNodeToneStyle(result.score, isCurrent);
            } else if (isCurrent) {
              nodeClass =
                'border-[var(--cc-copper)] bg-[var(--cc-copper-soft)] text-[var(--cc-ink)] ring-2 ring-[var(--cc-copper)]/30 shadow-xs';
            } else if (isPlayable) {
              nodeClass =
                'border-[var(--cc-border-strong)] bg-[var(--cc-surface)] text-[var(--cc-ink)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--cc-copper)]';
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
                className={`ui-press hit-target-44 relative inline-flex h-8 w-8 flex-col items-center justify-center rounded-[9px] border font-mono-num text-xs font-semibold sm:h-9 sm:w-9 ${nodeClass}`}
              >
                {result ? (
                  <>
                    <span className="text-[8.5px] font-medium leading-none opacity-65">
                      #{idx + 1}
                    </span>
                    <span className="mt-0.5 text-[11.5px] font-bold leading-none">
                      {result.score}
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-1 bottom-0.5 h-[2.5px] overflow-hidden rounded-full bg-current/15"
                    >
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${Math.max(8, result.score)}%`,
                          backgroundColor: getNodeBarColor(result.score),
                        }}
                      />
                    </span>
                  </>
                ) : (
                  <span>{idx + 1}</span>
                )}
                {result && result.score >= 90 && (
                  <Check
                    className="ui-check-pop absolute -top-1.5 -right-1.5 h-3.5 w-3.5 rounded-full bg-[var(--cc-success)] p-0.5 text-[var(--cc-primary-ink)] ring-2 ring-[var(--cc-surface)]"
                    strokeWidth={2.4}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Cumulative Purity & optional Report / Daily return trigger */}
        <div className="flex shrink-0 items-center gap-1.5 md:justify-self-end md:gap-2.5">
          {mode === 'archive' && onReturnToDaily && (
            <button
              type="button"
              onClick={onReturnToDaily}
              aria-label="Return to today's daily edition"
              className="ui-press inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[var(--cc-border-strong)] bg-[var(--cc-surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--cc-ink)] hover:border-[var(--cc-copper)] hover:text-[var(--cc-copper-ink)] md:hidden"
            >
              <ArrowLeft className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Daily</span>
            </button>
          )}
          <div className="flex items-baseline gap-1 rounded-full border border-[var(--cc-border)]/80 bg-[var(--cc-surface-subtle)]/75 px-2.5 py-1 text-xs sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:text-sm">
            <span className="hidden text-[var(--cc-ink-secondary)] sm:inline">Purity</span>
            <span className="font-mono-num font-semibold text-[var(--cc-ink)]">
              {totalScore}
            </span>
            <span className="font-mono-num text-[11px] text-[var(--cc-ink-secondary)] sm:text-xs">
              /{ROUNDS_PER_EDITION * 100}
            </span>
          </div>

          {completed && (
            <button
              type="button"
              onClick={onOpenSummary}
              className="ui-press inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--cc-primary)] bg-[var(--cc-primary)]/10 px-2.5 py-1 text-xs font-semibold text-[var(--cc-primary)] hover:bg-[var(--cc-primary)]/18 sm:px-3"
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
