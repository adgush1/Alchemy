import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronRight, CircleDot, Clock, FlaskConical, Lock, X } from 'lucide-react';
import {
  CATEGORY_META,
  getDateKeyForEdition,
  getEditionByNumber,
  getMsUntilNextDaily,
  ROUNDS_PER_EDITION,
  TOTAL_EDITIONS,
} from '../data/puzzles';
import { loadArchiveProgress, loadCompletedEditions } from '../lib/storage';
import { SpecimenIllustration } from './SpecimenIllustration';
import type {
  DailyProgress,
  GameMode,
  Puzzle,
  PuzzleCategory,
  SpecimenIllustrationId,
} from '../types/game';

export interface ArchiveDrawerProps {
  open: boolean;
  mode: GameMode;
  activeEditionNumber: number;
  dailyEditionNumber: number;
  dailyProgress?: DailyProgress;
  onClose: () => void;
  onSelectEdition: (editionNumber: number) => void;
  onLaunchPractice: (category: PuzzleCategory | 'all') => void;
}

function formatShortDate(dateKey: string): string {
  const parsed = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((v) => String(v).padStart(2, '0')).join(':');
}

const PRACTICE_CATEGORIES: Array<PuzzleCategory | 'all'> = [
  'all',
  'food',
  'materials',
  'earth',
  'money',
  'life',
];

function resolveCompletedScore(raw: unknown, editionNumber: number): { completed: boolean; score: number | null } {
  if (Array.isArray(raw)) {
    return { completed: raw.includes(editionNumber), score: null };
  }
  if (raw && typeof raw === 'object') {
    const entry = (raw as Record<number, unknown>)[editionNumber];
    if (typeof entry === 'number') {
      return { completed: true, score: entry };
    }
    if (entry && typeof entry === 'object') {
      const obj = entry as { totalScore?: unknown; score?: unknown };
      if (typeof obj.totalScore === 'number') return { completed: true, score: obj.totalScore };
      if (typeof obj.score === 'number') return { completed: true, score: obj.score };
      return { completed: true, score: null };
    }
  }
  return { completed: false, score: null };
}

export function ArchiveDrawer({
  open,
  mode,
  activeEditionNumber,
  dailyEditionNumber,
  dailyProgress,
  onClose,
  onSelectEdition,
  onLaunchPractice,
}: ArchiveDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const [msUntilNext, setMsUntilNext] = useState<number>(() => getMsUntilNextDaily());

  useEffect(() => {
    if (!open) return;
    setMsUntilNext(getMsUntilNextDaily());
    const id = window.setInterval(() => {
      setMsUntilNext(getMsUntilNextDaily());
    }, 1000);
    return () => window.clearInterval(id);
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      document.body.style.overflow = 'hidden';
      if (!dialog.open) {
        dialog.showModal();
      }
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

  const releasedCount = Math.max(1, Math.min(dailyEditionNumber, TOTAL_EDITIONS));
  const upcomingCount = Math.max(0, TOTAL_EDITIONS - releasedCount);

  const editions = useMemo(() => {
    const completedRaw: unknown = open ? loadCompletedEditions() : {};
    return Array.from({ length: releasedCount }, (_, idx) => {
      const editionNumber = releasedCount - idx;
      const puzzles = getEditionByNumber(editionNumber);
      const isToday = editionNumber === dailyEditionNumber;
      const progress = isToday && dailyProgress
        ? dailyProgress
        : open
          ? loadArchiveProgress(editionNumber)
          : null;
      const fromCompleted = resolveCompletedScore(completedRaw, editionNumber);

      const solvedCount = progress ? Object.keys(progress.results).length : 0;
      const isCompleted =
        Boolean(progress?.completed) || fromCompleted.completed;
      const score = progress?.completed
        ? progress.totalScore
        : fromCompleted.score;
      const hideSpoilers = isToday && !isCompleted;

      return {
        editionNumber,
        dateLabel: formatShortDate(getDateKeyForEdition(editionNumber)),
        firstTitle: hideSpoilers
          ? 'Today’s Daily Concoct'
          : (puzzles[0]?.title ?? `Edition ${editionNumber}`),
        firstIllustration: (puzzles[0]?.illustration ??
          'nutella-jar') as SpecimenIllustrationId,
        hideSpoilers,
        previewNames: hideSpoilers
          ? []
          : puzzles.slice(1, 3).map((p: Puzzle) => p.title),
        isToday,
        isCompleted,
        solvedCount,
        score,
      };
    });
  }, [open, releasedCount, dailyEditionNumber, dailyProgress]);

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
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-[min(440px,100vw)] overflow-visible border-0 bg-transparent p-0 text-[var(--cc-ink)] [&::backdrop]:bg-[oklch(12%_0.015_250/0.55)] [&::backdrop]:backdrop-blur-[2px]"
    >
      <div className="ui-dialog-enter flex h-full max-h-dvh flex-col overflow-hidden border-l border-[var(--cc-border)] bg-[var(--cc-surface)] shadow-[var(--cc-shadow-modal)]">
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--cc-border)] px-5 py-4">
          <h2
            id={titleId}
            className="font-display text-2xl font-medium text-[var(--cc-ink)]"
          >
            Edition Archive
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edition archive"
            className="ui-press hit-target-44 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]"
          >
            <X className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          <div className="space-y-2">
            {editions.map((ed) => {
              const isSelected =
                (mode === 'archive' && activeEditionNumber === ed.editionNumber) ||
                (mode === 'daily' && ed.isToday);

              return (
                <button
                  key={ed.editionNumber}
                  type="button"
                  onClick={() => {
                    onSelectEdition(ed.editionNumber);
                    onClose();
                  }}
                  className={`ui-press flex w-full items-center gap-3 rounded-[14px] border p-3.5 text-left ${
                    isSelected
                      ? 'border-[var(--cc-copper)] bg-[var(--cc-copper-soft)]'
                      : 'border-[var(--cc-border)] bg-[var(--cc-surface-raised)] hover:border-[var(--cc-border-strong)]'
                  }`}
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] p-1.5">
                    {ed.hideSpoilers ? (
                      <FlaskConical
                        className="h-5 w-5 text-[var(--cc-primary)]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    ) : (
                      <SpecimenIllustration id={ed.firstIllustration} size={36} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-xs font-semibold text-[var(--cc-ink-secondary)]">
                        No. {String(ed.editionNumber).padStart(2, '0')} · {ed.dateLabel}
                      </span>
                      {ed.isToday && (
                        <span className="rounded-full bg-[var(--cc-primary)]/14 px-2 py-0.5 text-[11px] font-semibold text-[var(--cc-primary)]">
                          Today
                        </span>
                      )}
                      {ed.isCompleted && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cc-success-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--cc-success)]">
                          <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
                          <span>
                            {ed.score !== null ? (
                              <span className="font-mono-num">{ed.score} / 500</span>
                            ) : (
                              'Completed'
                            )}
                          </span>
                        </span>
                      )}
                      {!ed.isCompleted && ed.solvedCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cc-warn-bg)] px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[var(--cc-warn)]">
                          <CircleDot className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
                          <span>
                            {ed.solvedCount}/{ROUNDS_PER_EDITION}
                          </span>
                        </span>
                      )}
                    </div>

                    <p className="mt-1 truncate text-sm font-semibold text-[var(--cc-ink)]">
                      {ed.firstTitle}
                    </p>
                    {ed.hideSpoilers ? (
                      <p className="mt-0.5 truncate text-xs text-[var(--cc-muted)]">
                        {ROUNDS_PER_EDITION} everyday specimens
                      </p>
                    ) : ed.previewNames.length > 0 ? (
                      <p className="mt-0.5 truncate text-xs text-[var(--cc-muted)]">
                        {ed.previewNames.join(' · ')} &amp; more
                      </p>
                    ) : null}
                  </div>

                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-[var(--cc-muted)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>
              );
            })}

            {/* Locked Upcoming Daily Edition card */}
            <div className="flex w-full items-center gap-3 rounded-[14px] border border-dashed border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/55 p-3.5 text-left">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface)] text-[var(--cc-muted)]">
                <Lock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num text-xs font-semibold text-[var(--cc-ink-secondary)]">
                    No. {String(dailyEditionNumber + 1).padStart(2, '0')} ·{' '}
                    {formatShortDate(getDateKeyForEdition(dailyEditionNumber + 1))}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--cc-ink-secondary)]">
                    <Clock className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>Unlocks at 12:00 AM</span>
                  </span>
                </div>

                <p className="mt-1 truncate text-sm font-semibold text-[var(--cc-ink)]">
                  Next Daily Concoct
                </p>
                <p className="mt-0.5 font-mono-num text-xs text-[var(--cc-muted)]">
                  Refreshes automatically in {formatCountdown(msUntilNext)}
                </p>
                {upcomingCount > 0 && (
                  <p className="mt-1 text-[11px] text-[var(--cc-ink-secondary)]">
                    {upcomingCount} upcoming {upcomingCount === 1 ? 'edition' : 'editions'} queued — 1 new game unlocks every day at 12:00 AM
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Quick launch into Practice Mode */}
          <div className="mt-6 border-t border-[var(--cc-border)] pt-5">
            <div className="flex items-center gap-2">
              <FlaskConical
                className="h-4 w-4 shrink-0 text-[var(--cc-primary)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h3 className="font-display text-lg font-medium text-[var(--cc-ink)]">
                Practice Lab
              </h3>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--cc-ink-secondary)]">
              Pour unlimited single specimens by domain without affecting your daily streak.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {PRACTICE_CATEGORIES.map((cat) => {
                const label = cat === 'all' ? 'All Domains' : CATEGORY_META[cat].label;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      onLaunchPractice(cat);
                      onClose();
                    }}
                    className="ui-press min-h-[38px] rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--cc-ink)] hover:border-[var(--cc-primary)] hover:text-[var(--cc-primary)]"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
