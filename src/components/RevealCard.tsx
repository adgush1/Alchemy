import { useEffect, useState } from 'react';
import { getScoreTone } from '../lib/scoring';
import type { Puzzle } from '../types/game';

export interface RevealCardProps {
  puzzle: Puzzle;
  score: number;
}

const SEAL_COLOR_BY_TONE = {
  master: 'var(--cc-success)',
  close: 'var(--cc-primary)',
  warm: 'var(--cc-warn)',
  off: 'var(--cc-danger)',
} as const;

const VERDICT_BY_TONE = {
  master: 'Master Pour',
  close: 'Sharp Eye',
  warm: 'Close Mix',
  off: 'Off Balance',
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
      className="relative inline-flex h-[58px] w-[58px] shrink-0 items-center justify-center"
      style={{ color: sealColor }}
      aria-hidden="true"
    >
      <svg
        width="58"
        height="58"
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
        <span className="text-[18px] font-bold text-[var(--cc-ink)]">
          {displayScore}
        </span>
        <span className="mt-0.5 text-[8px] font-medium text-[var(--cc-muted)]">
          /100
        </span>
      </div>
    </div>
  );
}

export function RevealCard({
  puzzle,
  score,
}: RevealCardProps) {
  const tone = getScoreTone(score);
  const sealColor = SEAL_COLOR_BY_TONE[tone];
  const verdict = VERDICT_BY_TONE[tone];

  return (
    <section
      aria-label="Specimen reveal analysis"
      className="ui-stagger-item relative mx-auto w-full max-w-2xl overflow-hidden rounded-[16px] border border-[var(--cc-border)] bg-[var(--cc-surface)]/90 py-3 pr-4 pl-5 shadow-[var(--cc-shadow-card)] backdrop-blur-md sm:py-3.5 sm:pr-5 sm:pl-6"
    >
      {/* Subtle tone-tinted archival edge bar */}
      <span
        aria-hidden="true"
        className="absolute inset-y-3 left-1.5 w-[3.5px] rounded-full"
        style={{ backgroundColor: sealColor }}
      />

      <div className="flex min-w-0 items-start gap-3.5">
        <ArchivalPurityStamp
          key={`${puzzle.id}-${score}`}
          score={score}
          sealColor={sealColor}
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em]"
              style={{ color: sealColor }}
            >
              {verdict}
            </span>
            <span aria-hidden="true" className="text-[var(--cc-border-strong)]">
              ·
            </span>
            <span className="font-mono-num text-[11px] font-medium text-[var(--cc-ink-secondary)]">
              Purity {score}/100
            </span>
          </div>

          <p className="mt-1 max-w-prose text-[13.5px] leading-relaxed text-[var(--cc-ink)] [text-wrap:pretty] sm:text-[14px]">
            {puzzle.labNote}
          </p>
          <p className="mt-1 font-mono-num text-[11px] text-[var(--cc-muted)]">
            Source · {puzzle.source}
          </p>
        </div>
      </div>
    </section>
  );
}
