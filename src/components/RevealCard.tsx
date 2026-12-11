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
      className="relative inline-flex h-[58px] w-[58px] shrink-0 items-center justify-center"
      style={{ color: sealColor }}
      aria-hidden="true"
    >
      <svg
        width="58"
        height="58"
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
      <span className="font-mono-num absolute inset-0 flex items-center justify-center text-[19px] font-semibold leading-none text-[var(--cc-ink)]">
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
      className="ui-stagger-item rounded-[16px] border border-[var(--cc-border)] bg-[var(--cc-surface)] p-4 shadow-[var(--cc-shadow-card)] sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cc-border)] pb-3.5">
        <div className="flex items-center gap-3">
          <ArchivalPurityStamp score={score} sealColor={sealColor} />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-[var(--cc-ink)]">
              Purity Score
            </span>
            <span className="font-mono-num text-xs text-[var(--cc-muted)]">
              <span className="sr-only">{score} </span>out of 100
            </span>
          </div>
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
