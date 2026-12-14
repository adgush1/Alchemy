import { useEffect, useState } from 'react';
import {
  ArrowRight,
  FileText,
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

const SEAL_COLOR_BY_TONE = {
  master: 'var(--cc-success)',
  close: 'var(--cc-primary)',
  warm: 'var(--cc-warn)',
  off: 'var(--cc-danger)',
} as const;

const SEAL_RADIUS = 22.5;
const SEAL_CIRCUMFERENCE = 2 * Math.PI * SEAL_RADIUS;

function ArchivalPurityStamp({
  score,
  sealColor,
}: {
  score: number;
  sealColor: string;
}) {
  const [displayScore, setDisplayScore] = useState<number>(score);
  const [arcProgress, setArcProgress] = useState<number>(0);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setDisplayScore(score);
      setArcProgress(score / 100);
      return;
    }

    setDisplayScore(0);
    setArcProgress(0);

    let rafId = 0;
    const frameKick = window.requestAnimationFrame(() => {
      setArcProgress(Math.max(0.03, score / 100));
    });

    const duration = 520;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(score * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frameKick);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [score]);

  const dashOffset = SEAL_CIRCUMFERENCE * (1 - arcProgress);

  return (
    <div
      className="relative inline-flex h-[62px] w-[62px] shrink-0 items-center justify-center"
      style={{ color: sealColor }}
      aria-hidden="true"
    >
      <svg
        width="62"
        height="62"
        viewBox="0 0 58 58"
        fill="none"
        className="ui-check-pop h-full w-full"
      >
        {/* Subtle ink wash inside seal */}
        <circle cx="29" cy="29" r="25" fill="currentColor" fillOpacity="0.08" />
        {/* Outer perforated apothecary border */}
        <circle
          cx="29"
          cy="29"
          r="26.5"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1.15"
          strokeDasharray="2.2 2.8"
        />
        {/* Base track ring */}
        <circle
          cx="29"
          cy="29"
          r={SEAL_RADIUS}
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="2.5"
        />
        {/* Animated purity arc */}
        <circle
          cx="29"
          cy="29"
          r={SEAL_RADIUS}
          stroke="currentColor"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeDasharray={SEAL_CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 29 29)"
          className="ui-ring-arc"
        />
      </svg>
      <div className="font-mono-num absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-[19px] font-bold text-[var(--cc-ink)]">
          {displayScore}
        </span>
        <span className="mt-0.5 text-[8.5px] font-medium text-[var(--cc-muted)]">
          /100
        </span>
      </div>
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
  const sealColor = SEAL_COLOR_BY_TONE[tone];

  const isPractice = mode === 'practice';
  const showReportCta = !isPractice && (isEditionComplete || !hasNextRound);

  return (
    <section
      aria-label="Specimen reveal analysis"
      className="ui-stagger-item relative mx-auto w-full max-w-2xl overflow-hidden rounded-[18px] border border-[var(--cc-border)] bg-[var(--cc-surface)]/90 py-3.5 pr-4 pl-5 shadow-[var(--cc-shadow-card)] backdrop-blur-md sm:py-4 sm:pr-5 sm:pl-6"
    >
      {/* Subtle tone-tinted archival edge bar */}
      <span
        aria-hidden="true"
        className="absolute inset-y-3 left-1.5 w-[3.5px] rounded-full"
        style={{ backgroundColor: sealColor }}
      />

      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <ArchivalPurityStamp
            key={`${puzzle.id}-${score}`}
            score={score}
            sealColor={sealColor}
          />

          <div className="min-w-0 flex-1">
            <span className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--cc-ink-secondary)]">
              Purity
              <span className="sr-only"> {score} out of 100</span>
            </span>

            <p className="mt-1 max-w-prose text-[13.5px] leading-relaxed text-[var(--cc-ink)] [text-wrap:pretty] sm:text-[14.5px]">
              {puzzle.labNote}
            </p>
            <p className="mt-1.5 font-mono-num text-[11px] text-[var(--cc-muted)]">
              Source · {puzzle.source}
            </p>
          </div>
        </div>

        <div className="shrink-0 sm:self-center">
          {showReportCta ? (
            <button
              type="button"
              onClick={onViewReport}
              className="cc-key-primary group inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[10px] px-5 py-2.5 text-sm font-semibold sm:w-auto"
            >
              <FileText className="h-[17px] w-[17px] shrink-0" strokeWidth={1.85} aria-hidden="true" />
              <span>View Lab Report</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onNext}
              className="cc-key-primary group inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[10px] ps-5 pe-4 py-2.5 text-sm font-semibold sm:w-auto"
            >
              {isPractice ? (
                <>
                  <Shuffle className="h-[17px] w-[17px] shrink-0" strokeWidth={1.85} aria-hidden="true" />
                  <span>Next Specimen</span>
                </>
              ) : (
                <>
                  <span>Next Specimen</span>
                  <ArrowRight
                    className="ui-arrow-nudge h-[17px] w-[17px] shrink-0"
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
