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
    sealColor: 'var(--cc-success)',
    Icon: Award,
  },
  close: {
    label: 'Close match',
    badgeClass:
      'border-[var(--cc-primary)]/35 bg-[var(--cc-primary)]/12 text-[var(--cc-primary)]',
    sealColor: 'var(--cc-primary)',
    Icon: CheckCircle2,
  },
  warm: {
    label: 'Getting warm',
    badgeClass:
      'border-[var(--cc-warn)]/35 bg-[var(--cc-warn-bg)] text-[var(--cc-warn)]',
    sealColor: 'var(--cc-warn)',
    Icon: Flame,
  },
  off: {
    label: 'Wayward mix',
    badgeClass:
      'border-[var(--cc-danger)]/35 bg-[var(--cc-danger-bg)] text-[var(--cc-danger)]',
    sealColor: 'var(--cc-danger)',
    Icon: AlertCircle,
  },
} as const;

function ArchivalPurityStamp({
  score,
  sealColor,
}: {
  score: number;
  sealColor: string;
}) {
  return (
    <div
      className="relative inline-flex h-[54px] w-[54px] shrink-0 items-center justify-center"
      style={{ color: sealColor }}
      aria-hidden="true"
    >
      <svg
        width="54"
        height="54"
        viewBox="0 0 58 58"
        fill="none"
        className="ui-badge-pop h-full w-full"
      >
        {/* Subtle ink wash inside seal */}
        <circle cx="29" cy="29" r="25.5" fill="currentColor" fillOpacity="0.09" />
        {/* Outer double-ringed apothecary stamp */}
        <circle
          cx="29"
          cy="29"
          r="26"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeDasharray="2.5 2.5"
        />
        <circle
          cx="29"
          cy="29"
          r="22.5"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle
          cx="29"
          cy="29"
          r="19"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeOpacity="0.45"
        />
        {/* Cardinal apothecary register ticks */}
        <line x1="29" y1="3" x2="29" y2="6.5" stroke="currentColor" strokeWidth="1.25" />
        <line x1="29" y1="51.5" x2="29" y2="55" stroke="currentColor" strokeWidth="1.25" />
        <line x1="3" y1="29" x2="6.5" y2="29" stroke="currentColor" strokeWidth="1.25" />
        <line x1="51.5" y1="29" x2="55" y2="29" stroke="currentColor" strokeWidth="1.25" />
      </svg>
      <span className="font-mono-num absolute inset-0 flex items-center justify-center text-[18px] font-semibold leading-none text-[var(--cc-ink)]">
        {score}
      </span>
    </div>
  );
}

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
  const { label, badgeClass, sealColor, Icon } = TONE_CONFIG[tone];

  const isPractice = mode === 'practice';
  const showReportCta = !isPractice && (isEditionComplete || !hasNextRound);

  return (
    <section
      aria-label="Specimen reveal analysis"
      className="ui-stagger-item mx-auto w-full max-w-2xl rounded-[18px] border border-[var(--cc-border)] bg-[var(--cc-surface)]/86 p-3 shadow-[var(--cc-shadow-card)] backdrop-blur-md sm:px-4 sm:py-3"
    >
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <ArchivalPurityStamp score={score} sealColor={sealColor} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[var(--cc-ink-secondary)]">
                Purity Score
                <span className="sr-only"> {score} out of 100</span>
              </span>
              <span
                className={`ui-badge-pop inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${badgeClass}`}
              >
                <Icon className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{label}</span>
              </span>
            </div>

            <p className="mt-1.5 max-w-prose text-[13.5px] leading-snug text-[var(--cc-ink)] [text-wrap:pretty] sm:text-sm">
              {puzzle.labNote}
            </p>
            <p className="mt-1 text-[11.5px] text-[var(--cc-ink-secondary)]">
              Source: {puzzle.source}
            </p>
          </div>
        </div>

        <div className="shrink-0 sm:self-center">
          {showReportCta ? (
            <button
              type="button"
              onClick={onViewReport}
              className="ui-press inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--cc-primary-ink)] shadow-sm hover:bg-[var(--cc-primary-hover)] sm:w-auto"
            >
              <FileText className="h-[17px] w-[17px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>View Lab Report</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onNext}
              className="ui-press inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--cc-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--cc-primary-ink)] shadow-sm hover:bg-[var(--cc-primary-hover)] sm:w-auto"
            >
              {isPractice ? (
                <>
                  <Shuffle className="h-[17px] w-[17px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Next Specimen</span>
                </>
              ) : (
                <>
                  <span>Next Specimen</span>
                  <ArrowRight className="h-[17px] w-[17px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
