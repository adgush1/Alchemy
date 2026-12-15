import { useEffect, useId, useRef, useState } from 'react';
import {
  Archive,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Flame,
  FlaskConical,
  Users,
  X,
} from 'lucide-react';
import { getMsUntilNextDaily, ROUNDS_PER_EDITION } from '../data/puzzles';
import { playButtonClick, playSuccessPing } from '../lib/audio';
import { resolvePuzzleVisuals } from '../lib/materialVisuals';
import { formatShareText, getRankTier, getScoreTone } from '../lib/scoring';
import { downloadLabCard } from '../lib/shareCard';
import type { AuthUser } from '../types/account';
import type {
  GameMode,
  PlayerStats,
  Puzzle,
  RoundResult,
  ThemeMode,
} from '../types/game';

export interface SummaryModalProps {
  open: boolean;
  mode: GameMode;
  theme: ThemeMode;
  muted: boolean;
  editionNumber: number;
  dateKey: string;
  puzzles: Puzzle[];
  results: Record<number, RoundResult>;
  totalScore: number;
  stats: PlayerStats;
  user?: AuthUser | null;
  onClose: () => void;
  onInspectRound: (roundIndex: number) => void;
  onOpenFriends?: () => void;
  onOpenAuth?: () => void;
  onOpenArchive?: () => void;
  onStartPractice?: () => void;
  onAnnounce: (message: string) => void;
}

function formatDateLabel(dateKey: string, mode: GameMode, editionNumber: number): string {
  if (mode === 'practice') {
    return 'Practice Lab';
  }
  if (mode === 'archive') {
    return `Archive · No. ${editionNumber}`;
  }
  const parsed = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((v) => String(v).padStart(2, '0'))
    .join(':');
}

function StackedComparisonBar({
  values,
  puzzle,
  label,
  theme,
}: {
  values: number[];
  puzzle: Puzzle;
  label: string;
  theme: ThemeMode;
}) {
  const visuals = resolvePuzzleVisuals(puzzle.ingredients, theme);
  let cursor = 0;
  return (
    <div className="flex items-center gap-2">
      <span className="w-8 shrink-0 font-mono-num text-[10px] font-medium text-[var(--cc-muted)]">
        {label}
      </span>
      <svg
        viewBox="0 0 200 10"
        preserveAspectRatio="none"
        className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--cc-surface-subtle)]"
        role="img"
        aria-label={`${label}: ${puzzle.ingredients
          .map((ing, idx) => `${ing.name} ${values[idx] ?? 0}%`)
          .join(', ')}`}
      >
        {puzzle.ingredients.map((ing, idx) => {
          const pct = Math.max(0, values[idx] ?? 0);
          const x = cursor * 2;
          const width = pct * 2;
          cursor += pct;
          if (width <= 0) return null;
          return (
            <rect
              key={ing.id}
              x={x}
              y={0}
              width={width}
              height={10}
              fill={visuals[idx]?.fill ?? 'var(--cc-primary)'}
              stroke="var(--cc-surface)"
              strokeWidth="0.75"
            />
          );
        })}
      </svg>
    </div>
  );
}

export function SummaryModal({
  open,
  mode,
  theme,
  muted,
  editionNumber,
  dateKey,
  puzzles,
  results,
  totalScore,
  stats,
  user,
  onClose,
  onInspectRound,
  onOpenFriends,
  onOpenAuth,
  onOpenArchive,
  onStartPractice,
  onAnnounce,
}: SummaryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  const [countdown, setCountdown] = useState(() => formatCountdown(getMsUntilNextDaily()));
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [animatedTotal, setAnimatedTotal] = useState<number>(totalScore);

  useEffect(() => {
    if (!open) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setAnimatedTotal(totalScore);
      return;
    }
    setAnimatedTotal(0);
    let rafId = 0;
    const start = performance.now();
    const duration = 560;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimatedTotal(Math.round(totalScore * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [open, totalScore]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      document.body.style.overflow = 'hidden';
      if (!dialog.open) {
        dialog.showModal();
      }
      setCopied(false);
    } else {
      if (dialog.open) {
        dialog.close();
      }
      document.body.style.overflow = '';
      previousFocusRef.current?.focus();
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open || mode !== 'daily') return;
    setCountdown(formatCountdown(getMsUntilNextDaily()));
    const timer = window.setInterval(() => {
      setCountdown(formatCountdown(getMsUntilNextDaily()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, mode]);

  const maxScore = ROUNDS_PER_EDITION * 100;
  const rank = getRankTier(totalScore, maxScore);
  const scorePct = Math.max(0, Math.min(100, Math.round((totalScore / maxScore) * 100)));
  const paddedEdition = String(editionNumber).padStart(2, '0');

  const orderedResults: RoundResult[] = puzzles
    .map((_, idx) => results[idx])
    .filter((item): item is RoundResult => Boolean(item));

  const handleCopy = async () => {
    const text = formatShareText(editionNumber, dateKey, orderedResults, puzzles);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      playSuccessPing(muted);
      onAnnounce('Edition results copied to clipboard.');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      playSuccessPing(muted);
      onAnnounce('Edition results copied to clipboard.');
    }
  };

  const handleDownloadCard = async () => {
    if (exporting) return;
    playButtonClick(muted, 'secondary');
    setExporting(true);
    try {
      await downloadLabCard({
        editionNumber,
        dateLabel: formatDateLabel(dateKey, mode, editionNumber),
        totalScore,
        rank,
        results: orderedResults,
        puzzles,
        theme,
      });
      playSuccessPing(muted);
      onAnnounce('Lab Card PNG downloaded.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-auto max-h-[90dvh] w-full max-w-[min(560px,calc(100vw-2rem))] overflow-visible border-0 bg-transparent p-0 text-[var(--cc-ink)] [&::backdrop]:bg-[oklch(12%_0.015_250/0.55)] [&::backdrop]:backdrop-blur-[2px]"
    >
      <div className="ui-dialog-enter flex max-h-[88dvh] flex-col overflow-hidden rounded-[20px] border border-[var(--cc-border)] bg-[var(--cc-surface)] shadow-[var(--cc-shadow-modal)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--cc-border)] px-5 py-4 sm:px-6">
          <div>
            <p className="font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--cc-copper-ink)]">
              {mode === 'practice'
                ? 'Practice Lab'
                : mode === 'archive'
                  ? `Archive · No. ${paddedEdition}`
                  : `Daily Concoct · No. ${paddedEdition}`}
            </p>
            <h2
              id={titleId}
              className="mt-0.5 font-display text-xl font-medium text-[var(--cc-ink)] [text-wrap:balance] sm:text-2xl"
            >
              Lab Report
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lab report"
            className="ui-press hit-target-44 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]"
          >
            <X className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-3.5 sm:px-6">
          {/* Score + Rank Seal */}
          <div className="rounded-[14px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-num text-3xl font-semibold text-[var(--cc-ink)] sm:text-4xl">
                    {animatedTotal}
                  </span>
                  <span className="font-mono-num text-sm text-[var(--cc-muted)] sm:text-base">
                    / {maxScore}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--cc-ink-secondary)]">
                  Total edition purity
                </p>
              </div>

              <div className="ui-badge-pop flex items-center gap-2 rounded-full border border-[var(--cc-copper)]/40 bg-[var(--cc-copper-soft)] px-3.5 py-1.5 text-[var(--cc-copper-ink)]">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <circle cx="10" cy="10" r="8.25" stroke="currentColor" strokeWidth="1.5" />
                  <path
                    d="M10 4.8L11.6 8.1L15.2 8.6L12.6 11.1L13.2 14.7L10 13L6.8 14.7L7.4 11.1L4.8 8.6L8.4 8.1L10 4.8Z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="text-sm font-semibold">{rank}</span>
              </div>
            </div>

            {/* Edition purity meter */}
            <div
              aria-hidden="true"
              className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--cc-border)]/70"
            >
              <div
                className="h-full rounded-full bg-[var(--cc-primary)] transition-[width] duration-500 ease-out"
                style={{ width: `${open ? scorePct : 0}%` }}
              />
            </div>
          </div>

          {/* 5 miniature twin stacked-bar comparisons */}
          <div className="mt-3 space-y-1.5" aria-label="Round by round comparison">
            <div className="flex items-center justify-between px-0.5 text-[11px] text-[var(--cc-muted)]">
              <span className="font-medium text-[var(--cc-ink-secondary)]">
                Specimen Breakdown
              </span>
              <span>Tap any row to inspect</span>
            </div>
            {puzzles.map((puzzle, idx) => {
              const res = results[idx];
              if (!res) return null;
              const tone = getScoreTone(res.score);
              const badgeColor =
                tone === 'master'
                  ? 'bg-[var(--cc-success-bg)] text-[var(--cc-success)]'
                  : tone === 'close'
                    ? 'bg-[var(--cc-primary)]/12 text-[var(--cc-primary)]'
                    : tone === 'warm'
                      ? 'bg-[var(--cc-warn-bg)] text-[var(--cc-warn)]'
                      : 'bg-[var(--cc-danger-bg)] text-[var(--cc-danger)]';

              return (
                <button
                  key={puzzle.id}
                  type="button"
                  onClick={() => {
                    onInspectRound(idx);
                  }}
                  style={{ '--stagger-i': idx } as React.CSSProperties}
                  className="ui-stagger-item ui-press group block w-full rounded-[12px] border border-[var(--cc-border)] bg-[var(--cc-surface-raised)] px-3 py-2 text-left transition-[border-color] duration-150 hover:border-[var(--cc-copper)]"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-[13px] font-medium text-[var(--cc-ink)]">
                      {puzzle.title}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono-num text-[11px] font-semibold ${badgeColor}`}
                      >
                        {res.score} / 100
                      </span>
                      <ChevronRight
                        className="ui-arrow-nudge h-3.5 w-3.5 text-[var(--cc-muted)]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <StackedComparisonBar values={res.guess} puzzle={puzzle} label="Your" theme={theme} />
                    <StackedComparisonBar values={res.actual} puzzle={puzzle} label="True" theme={theme} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Streak & Live Daily Countdown (omitted in practice mode) */}
          {mode !== 'practice' && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3.5 py-2 text-xs text-[var(--cc-ink-secondary)]">
              <div className="flex items-center gap-1.5">
                <Flame className="h-4 w-4 shrink-0 text-[var(--cc-copper)]" strokeWidth={1.75} aria-hidden="true" />
                <span>Streak:</span>
                <span className="font-mono-num font-semibold text-[var(--cc-ink)]">
                  {stats.currentStreak}
                </span>
              </div>

              {mode === 'daily' && (
                <div className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 shrink-0 text-[var(--cc-ink-secondary)]" strokeWidth={1.75} aria-hidden="true" />
                  <span>Next daily edition in</span>
                  <span className="font-mono-num font-semibold text-[var(--cc-ink)]">
                    {countdown}
                  </span>
                </div>
              )}
            </div>
          )}

          {mode === 'daily' && (onOpenFriends || onOpenAuth) && (
            <button
              type="button"
              onClick={() => {
                playButtonClick(muted, 'secondary');
                onClose();
                if (user) {
                  onOpenFriends?.();
                } else {
                  onOpenAuth?.();
                }
              }}
              className="ui-press mt-2.5 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-[12px] border border-[var(--cc-border)] bg-[var(--cc-surface-raised)] px-3.5 py-2 text-xs font-semibold text-[var(--cc-ink)] hover:border-[var(--cc-primary)] hover:text-[var(--cc-primary)]"
            >
              <Users className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>
                {user
                  ? 'Compare with Friends on Today’s Board'
                  : 'Sign in to Compare Scores with Friends'}
              </span>
            </button>
          )}

          {(onOpenArchive || onStartPractice) && (
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {onOpenArchive && (
                <button
                  type="button"
                  onClick={onOpenArchive}
                  className="ui-press flex min-h-[38px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--cc-ink-secondary)] hover:border-[var(--cc-border-strong)] hover:text-[var(--cc-ink)]"
                >
                  <Archive className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Play Archive</span>
                </button>
              )}
              {onStartPractice && (
                <button
                  type="button"
                  onClick={onStartPractice}
                  className="ui-press flex min-h-[38px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--cc-ink-secondary)] hover:border-[var(--cc-primary)] hover:text-[var(--cc-primary)]"
                >
                  <FlaskConical className="h-3.5 w-3.5 shrink-0 text-[var(--cc-primary)]" strokeWidth={1.75} aria-hidden="true" />
                  <span>{mode === 'practice' ? 'New Practice Game' : 'Practice Lab'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Pinned Share & Export actions */}
        <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--cc-border)] bg-[var(--cc-surface)] px-5 py-3.5 sm:grid-cols-2 sm:px-6">
          <button
            type="button"
            onClick={handleCopy}
            className="cc-key-primary flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] px-4 py-2 text-sm font-semibold"
          >
            {copied ? (
              <>
                <Check className="ui-check-pop h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                <span>Copied Results</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Copy Results</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadCard}
            aria-busy={exporting}
            aria-disabled={exporting}
            className="cc-key-secondary flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] px-4 py-2 text-sm font-semibold"
          >
            <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{exporting ? 'Preparing PNG…' : 'Download Lab Card'}</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
