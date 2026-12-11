import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import type { PlayerStats } from '../types/game';

export interface StatsModalProps {
  open: boolean;
  stats: PlayerStats;
  onClose: () => void;
}

const DISTRIBUTION_BUCKETS: Array<{ index: number; label: string }> = [
  { index: 4, label: '450–500' },
  { index: 3, label: '400–449' },
  { index: 2, label: '300–399' },
  { index: 1, label: '200–299' },
  { index: 0, label: '0–199' },
];

export function StatsModal({ open, stats, onClose }: StatsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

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

  const avgPurity =
    stats.editionsCompleted > 0
      ? Math.round(stats.totalPurityPoints / stats.editionsCompleted)
      : '—';

  const maxBucketCount = Math.max(1, ...stats.distribution);

  const metrics = [
    { label: 'Played', value: stats.editionsPlayed },
    { label: 'Completed', value: stats.editionsCompleted },
    { label: 'Avg Purity', value: avgPurity },
    { label: 'Streak', value: stats.currentStreak },
    { label: 'Best Streak', value: stats.maxStreak },
  ];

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
      className="m-auto max-h-[90dvh] w-full max-w-[min(480px,calc(100vw-2rem))] overflow-visible border-0 bg-transparent p-0 text-[var(--cc-ink)] [&::backdrop]:bg-[oklch(12%_0.015_250/0.55)] [&::backdrop]:backdrop-blur-[2px]"
    >
      <div className="ui-dialog-enter max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[20px] border border-[var(--cc-border)] bg-[var(--cc-surface)] p-5 shadow-[var(--cc-shadow-modal)] sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2
            id={titleId}
            className="font-display text-2xl font-medium text-[var(--cc-ink)]"
          >
            Alchemist Ledger
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close statistics"
            className="ui-press hit-target-44 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]"
          >
            <X className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* 5 key stat cells */}
        <dl className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="rounded-[12px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-2.5 py-3 text-center"
            >
              <dt className="text-[11px] font-medium text-[var(--cc-ink-secondary)]">
                {metric.label}
              </dt>
              <dd className="mt-1 font-mono-num text-xl font-semibold text-[var(--cc-ink)]">
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>

        {/* 5-tier score distribution horizontal bars */}
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-[var(--cc-ink)]">
            Edition Purity Distribution
          </h3>

          {stats.editionsCompleted === 0 ? (
            <p className="mt-2 rounded-[12px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-4 py-4 text-center text-xs text-[var(--cc-ink-secondary)]">
              Complete a 5-specimen edition to chart your purity distribution.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {DISTRIBUTION_BUCKETS.map(({ index, label }) => {
                const count = stats.distribution[index] ?? 0;
                const widthPct = count > 0 ? Math.max(8, Math.round((count / maxBucketCount) * 100)) : 0;
                return (
                  <div key={label} className="flex items-center gap-3">
                    <span className="w-16 shrink-0 font-mono-num text-xs text-[var(--cc-ink-secondary)]">
                      {label}
                    </span>
                    <div className="flex h-6 flex-1 items-center rounded-[6px] bg-[var(--cc-surface-subtle)] p-0.5">
                      {count > 0 && (
                        <div
                          style={{ width: `${widthPct}%` }}
                          className="flex h-full items-center justify-end rounded-[4px] bg-[var(--cc-primary)] px-2 font-mono-num text-[11px] font-semibold text-[var(--cc-primary-ink)]"
                        >
                          {count}
                        </div>
                      )}
                    </div>
                    {count === 0 && (
                      <span className="w-4 shrink-0 text-right font-mono-num text-xs text-[var(--cc-muted)]">
                        0
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
