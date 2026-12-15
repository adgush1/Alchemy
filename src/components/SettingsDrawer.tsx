import { useEffect, useId, useRef } from 'react';
import {
  Archive,
  BarChart3,
  ChevronRight,
  Flame,
  FlaskConical,
  HelpCircle,
  LogIn,
  Moon,
  Sun,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AuthUser } from '../types/account';
import type { PlayerStats, ThemeMode } from '../types/game';

export interface SettingsDrawerProps {
  open: boolean;
  editionNumber: number;
  muted: boolean;
  theme: ThemeMode;
  user: AuthUser | null;
  stats: PlayerStats;
  incomingRequestCount: number;
  onClose: () => void;
  onOpenAuth: () => void;
  onOpenFriends: (tab?: 'board' | 'friends' | 'account') => void;
  onOpenStats: () => void;
  onOpenHowToPlay: () => void;
  onOpenArchive: () => void;
  onStartPractice: () => void;
  onToggleMute: () => void;
  onToggleTheme: () => void;
}

export function SettingsDrawer({
  open,
  editionNumber,
  muted,
  theme,
  user,
  stats,
  incomingRequestCount,
  onClose,
  onOpenAuth,
  onOpenFriends,
  onOpenStats,
  onOpenHowToPlay,
  onOpenArchive,
  onStartPractice,
  onToggleMute,
  onToggleTheme,
}: SettingsDrawerProps) {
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
      : null;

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
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-[min(390px,100vw)] overflow-visible border-0 bg-transparent p-0 text-[var(--cc-ink)] [&::backdrop]:bg-[oklch(12%_0.015_250/0.52)] [&::backdrop]:backdrop-blur-[2px]"
    >
      <div className="cc-drawer-enter flex h-full max-h-dvh flex-col overflow-hidden border-l border-[var(--cc-border)] bg-[var(--cc-surface)] shadow-[var(--cc-shadow-modal)]">
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--cc-border)] px-5 py-4">
          <div>
            <h2
              id={titleId}
              className="font-display text-2xl font-medium text-[var(--cc-ink)]"
            >
              Menu
            </h2>
            <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[var(--cc-muted)]">
              Concoct · No. {String(editionNumber).padStart(2, '0')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="ui-press hit-target-44 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]"
          >
            <X className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 space-y-5">
          {/* 1. Profile & Friends Section */}
          <div>
            <p className="mb-2 font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--cc-muted)]">
              Profile
            </p>

            {user ? (
              <div className="rounded-[14px] border border-[var(--cc-border)] bg-[var(--cc-surface-raised)] p-3.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--cc-primary)] font-mono-num text-sm font-bold uppercase text-[var(--cc-primary-ink)]">
                    {(user.displayName || user.username).slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-[var(--cc-ink)]">
                        {user.displayName}
                      </p>
                      {stats.currentStreak > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-mono-num text-[11px] font-semibold text-[var(--cc-copper-ink)]">
                          <Flame className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          {stats.currentStreak}
                        </span>
                      )}
                    </div>
                    <p className="truncate font-mono-num text-xs text-[var(--cc-ink-secondary)]">
                      @{user.username}
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFriends('board');
                    }}
                    className="ui-press relative inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--cc-ink)] hover:border-[var(--cc-border-strong)]"
                  >
                    <Users className="h-3.5 w-3.5 shrink-0 text-[var(--cc-primary)]" strokeWidth={1.75} aria-hidden="true" />
                    <span>Friends</span>
                    {incomingRequestCount > 0 && (
                      <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--cc-copper)] px-1 font-mono-num text-[10px] font-bold text-white">
                        {incomingRequestCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFriends('account');
                    }}
                    className="ui-press inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--cc-ink)] hover:border-[var(--cc-border-strong)]"
                  >
                    <UserCheck className="h-3.5 w-3.5 shrink-0 text-[var(--cc-copper-ink)]" strokeWidth={1.75} aria-hidden="true" />
                    <span>Account</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-[14px] border border-[var(--cc-border)] bg-[var(--cc-surface-raised)] p-4">
                <p className="text-sm font-semibold text-[var(--cc-ink)]">
                  Sign in to sync &amp; add friends
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--cc-ink-secondary)]">
                  Track your streak across devices, share friend invite links, and compare daily scores.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="cc-key-primary mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[10px] px-4 py-2 text-xs font-semibold"
                >
                  <LogIn className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Sign in / Create Account</span>
                </button>
              </div>
            )}
          </div>

          {/* 2. Stats, Help & Modes */}
          <div>
            <p className="mb-2 font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--cc-muted)]">
              Game
            </p>
            <div className="divide-y divide-[var(--cc-border)] overflow-hidden rounded-[14px] border border-[var(--cc-border)] bg-[var(--cc-surface-raised)]">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStats();
                }}
                className="ui-press group flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--cc-surface-subtle)]/70"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <BarChart3 className="h-4 w-4 shrink-0 text-[var(--cc-primary)]" strokeWidth={1.75} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--cc-ink)]">Statistics</p>
                    <p className="font-mono-num text-[11px] text-[var(--cc-muted)]">
                      {stats.editionsCompleted > 0
                        ? `${stats.currentStreak}d streak · avg ${avgPurity}/500`
                        : 'Streaks, distribution & history'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="ui-arrow-nudge h-4 w-4 shrink-0 text-[var(--cc-muted)]" strokeWidth={1.75} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenHowToPlay();
                }}
                className="ui-press group flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--cc-surface-subtle)]/70"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <HelpCircle className="h-4 w-4 shrink-0 text-[var(--cc-copper-ink)]" strokeWidth={1.75} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--cc-ink)]">How to Play</p>
                    <p className="text-[11px] text-[var(--cc-muted)]">
                      Pouring, locking &amp; purity scoring
                    </p>
                  </div>
                </div>
                <ChevronRight className="ui-arrow-nudge h-4 w-4 shrink-0 text-[var(--cc-muted)]" strokeWidth={1.75} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenArchive();
                }}
                className="ui-press group flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--cc-surface-subtle)]/70"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Archive className="h-4 w-4 shrink-0 text-[var(--cc-ink-secondary)]" strokeWidth={1.75} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--cc-ink)]">Edition Archive</p>
                    <p className="text-[11px] text-[var(--cc-muted)]">
                      Replay today &amp; past daily editions
                    </p>
                  </div>
                </div>
                <ChevronRight className="ui-arrow-nudge h-4 w-4 shrink-0 text-[var(--cc-muted)]" strokeWidth={1.75} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartPractice();
                }}
                className="ui-press group flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--cc-surface-subtle)]/70"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <FlaskConical className="h-4 w-4 shrink-0 text-[var(--cc-primary)]" strokeWidth={1.75} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--cc-ink)]">Practice Lab</p>
                    <p className="text-[11px] text-[var(--cc-muted)]">
                      Play a fresh 5-specimen practice game
                    </p>
                  </div>
                </div>
                <ChevronRight className="ui-arrow-nudge h-4 w-4 shrink-0 text-[var(--cc-muted)]" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 3. Quick Preferences */}
          <div>
            <p className="mb-2 font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--cc-muted)]">
              Preferences
            </p>
            <div className="divide-y divide-[var(--cc-border)] overflow-hidden rounded-[14px] border border-[var(--cc-border)] bg-[var(--cc-surface-raised)]">
              <button
                type="button"
                role="switch"
                aria-checked={!muted}
                onClick={onToggleMute}
                className="ui-press flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--cc-surface-subtle)]/70"
              >
                <div className="flex items-center gap-3">
                  {muted ? (
                    <VolumeX className="h-4 w-4 shrink-0 text-[var(--cc-muted)]" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4 shrink-0 text-[var(--cc-primary)]" strokeWidth={1.75} aria-hidden="true" />
                  )}
                  <span className="text-sm font-semibold text-[var(--cc-ink)]">
                    Sound Effects
                  </span>
                </div>
                <span className="font-mono-num text-xs font-semibold text-[var(--cc-ink-secondary)]">
                  {muted ? 'Off' : 'On'}
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={theme === 'dark'}
                onClick={onToggleTheme}
                className="ui-press flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--cc-surface-subtle)]/70"
              >
                <div className="flex items-center gap-3">
                  {theme === 'light' ? (
                    <Sun className="h-4 w-4 shrink-0 text-[var(--cc-copper-ink)]" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4 shrink-0 text-[var(--cc-primary)]" strokeWidth={1.75} aria-hidden="true" />
                  )}
                  <span className="text-sm font-semibold text-[var(--cc-ink)]">
                    Appearance
                  </span>
                </div>
                <span className="font-mono-num text-xs font-semibold text-[var(--cc-ink-secondary)]">
                  {theme === 'dark' ? 'Dark' : 'Light'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
