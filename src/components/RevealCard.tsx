import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  FileText,
  Flame,
  Shuffle,
} from 'lucide-react';
import { getScoreTone } from '../lib/scoring';
import type { GameMode, Puzzle } from '../types/game';

export interface RevealCardProps {
  puzzle: Puzzle;
  score: number;
  mode: GameMode;
  isEditionComplete: boolean;
  hasNextRound: boolean;
  onNext: () => void;
  onViewReport: () => void;
}

const TONE_CONFIG = {
  master: {
    label: 'Spot on',
    badgeClass:
      'border-[var(--cc-success)]/35 bg-[var(--cc-success-bg)] text-[var(--cc-success)]',
    Icon: Award,
  },
  close: {
    label: 'Close match',
    badgeClass:
      'border-[var(--cc-primary)]/35 bg-[var(--cc-primary)]/12 text-[var(--cc-primary)]',
    Icon: CheckCircle2,
  },
  warm: {
    label: 'Getting warm',
    badgeClass:
      'border-[var(--cc-warn)]/35 bg-[var(--cc-warn-bg)] text-[var(--cc-warn)]',
    Icon: Flame,
  },
  off: {
    label: 'Wayward mix',
    badgeClass:
      'border-[var(--cc-danger)]/35 bg-[var(--cc-danger-bg)] text-[var(--cc-danger)]',
    Icon: AlertCircle,
  },
} as const;

export function RevealCard({
  puzzle,
  score,
  mode,
  isEditionComplete,
  hasNextRound,
  onNext,
  onViewReport,
}: RevealCardProps) {
  const tone = getScoreTone(score);
  const { label, badgeClass, Icon } = TONE_CONFIG[tone];

  const isPractice = mode === 'practice';
  const showReportCta = !isPractice && (isEditionComplete || !hasNextRound);

  return (
    <section
      aria-label="Specimen reveal analysis"
      className="ui-stagger-item rounded-[16px] border border-[var(--cc-border)] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-card)] sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cc-border)] pb-3.5">
        <div className="flex items-baseline gap-2">
          <span className="text-xs font-medium text-[var(--cc-ink-secondary)]">
            Purity
          </span>
          <span className="font-mono-num text-2xl font-semibold text-[var(--cc-ink)] sm:text-[28px]">
            {score}
          </span>
          <span className="font-mono-num text-sm text-[var(--cc-muted)]">
            / 100
          </span>
        </div>

        <span
          className={`ui-badge-pop inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badgeClass}`}
        >
          <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{label}</span>
        </span>
      </div>

      <div className="mt-3.5 space-y-2">
        <p className="max-w-prose text-[15px] leading-relaxed text-[var(--cc-ink)] [text-wrap:pretty]">
          {puzzle.labNote}
        </p>
        <p className="text-xs text-[var(--cc-muted)]">
          Source: {puzzle.source}
        </p>
      </div>

      <div className="mt-4">
        {showReportCta ? (
          <button
            type="button"
            onClick={onViewReport}
            className="ui-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--cc-primary)] px-5 py-2.5 text-[15px] font-semibold text-[var(--cc-primary-ink)] hover:bg-[var(--cc-primary-hover)]"
          >
            <FileText className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>View Lab Report</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="ui-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--cc-primary)] px-5 py-2.5 text-[15px] font-semibold text-[var(--cc-primary-ink)] hover:bg-[var(--cc-primary-hover)]"
          >
            {isPractice ? (
              <>
                <Shuffle className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Next Random Specimen</span>
              </>
            ) : (
              <>
                <span>Next Specimen</span>
                <ArrowRight className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </>
            )}
          </button>
        )}
      </div>
    </section>
  );
}
