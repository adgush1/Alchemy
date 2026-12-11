import { BarChart3, HelpCircle, LogIn, Moon, Sun, Users, Volume2, VolumeX } from 'lucide-react';
import type { AuthUser } from '../types/account';
import type { GameMode, ThemeMode } from '../types/game';

export interface HeaderProps {
  screen: 'home' | 'play';
  mode: GameMode;
  editionNumber: number;
  dateKey: string;
  muted: boolean;
  theme: ThemeMode;
  user: AuthUser | null;
  incomingRequestCount: number;
  onGoHome: () => void;
  onChangeMode: (mode: GameMode) => void;
  onOpenArchive: () => void;
  onOpenAuth: () => void;
  onOpenFriends: (tab?: 'board' | 'friends' | 'account') => void;
  onOpenHowToPlay: () => void;
  onOpenStats: () => void;
  onToggleMute: () => void;
  onToggleTheme: () => void;
}

function formatDisplayDate(dateKey: string): string {
  const parsed = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function Header({
  screen,
  mode,
  editionNumber,
  dateKey,
  muted,
  theme,
  user,
  incomingRequestCount,
  onGoHome,
  onChangeMode,
  onOpenArchive,
  onOpenAuth,
  onOpenFriends,
  onOpenHowToPlay,
  onOpenStats,
  onToggleMute,
  onToggleTheme,
}: HeaderProps) {
  const formattedDate = formatDisplayDate(dateKey);

  const metaLabel =
    mode === 'daily'
      ? `No. ${editionNumber} · ${formattedDate}`
      : mode === 'archive'
        ? `Archive · No. ${editionNumber}`
        : 'Practice Lab';

  const compactMetaLabel =
    mode === 'daily'
      ? `No. ${editionNumber}`
      : mode === 'archive'
        ? `Arc. ${editionNumber}`
        : 'Practice';

  const handleModeClick = (nextMode: GameMode) => {
    if (nextMode === 'archive') {
      onOpenArchive();
      return;
    }
    onChangeMode(nextMode);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--cc-border)] bg-[var(--cc-surface)]/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr]">
        {/* Brand mark + wordmark button (returns to Home) + inline edition metadata */}
        <div className="flex min-w-0 items-center gap-2.5 md:justify-self-start">
          <button
            type="button"
            onClick={onGoHome}
            aria-label="Concoct home"
            className="ui-press -ml-1.5 inline-flex min-h-[40px] items-center gap-2.5 rounded-[10px] px-1.5 py-1 text-left hover:bg-[var(--cc-surface-subtle)]"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="shrink-0 text-[var(--cc-ink)]"
            >
              {/* Copper stopper collar */}
              <rect
                x="10.5"
                y="3"
                width="7"
                height="2.5"
                rx="1"
                fill="var(--cc-copper)"
              />
              {/* Borosilicate round-bottom flask outline */}
              <path
                d="M11.5 5.5V10.4L6.1 19.3C5.2 20.8 6.3 22.8 8.1 22.8H19.9C21.7 22.8 22.8 20.8 21.9 19.3L16.5 10.4V5.5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Liquid layer inside flask */}
              <path
                d="M8.7 16.5H19.3L20.8 19C21.3 19.8 20.7 20.9 19.7 20.9H8.3C7.3 20.9 6.7 19.8 7.2 19L8.7 16.5Z"
                fill="var(--cc-primary)"
                opacity="0.88"
              />
              {/* Graduation tick marks */}
              <line
                x1="12.5"
                y1="9"
                x2="14.5"
                y2="9"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <line
                x1="11.2"
                y1="13"
                x2="13.8"
                y2="13"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>

            <span className="font-display text-xl font-semibold text-[var(--cc-ink)] sm:text-[22px]">
              Concoct
            </span>
          </button>

          {screen === 'play' && (
            <>
              <span
                className="hidden truncate font-mono-num text-xs text-[var(--cc-ink-secondary)] sm:inline"
                title={metaLabel}
              >
                {metaLabel}
              </span>
              <span className="truncate font-mono-num text-xs text-[var(--cc-ink-secondary)] sm:hidden">
                {compactMetaLabel}
              </span>
            </>
          )}
        </div>

        {/* Mode switcher: single-row on md+, clean second row on mobile 375px */}
        <nav
          aria-label="Game modes"
          className="order-3 flex w-full items-center justify-center md:order-2 md:w-auto md:justify-self-center"
        >
          <div className="inline-flex w-full items-center rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] p-1 md:w-auto">
            {(
              [
                { id: 'daily', label: 'Daily' },
                { id: 'archive', label: 'Archive' },
                { id: 'practice', label: 'Practice' },
              ] as const
            ).map((item) => {
              const isActive = screen === 'play' && mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleModeClick(item.id)}
                  aria-pressed={isActive}
                  className={`ui-press min-h-[36px] flex-1 rounded-full px-3.5 py-1.5 text-xs font-semibold sm:text-[13px] md:flex-initial ${
                    isActive
                      ? 'bg-[var(--cc-surface)] text-[var(--cc-ink)] shadow-xs'
                      : 'text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Utility icon controls */}
        <div className="order-2 flex items-center gap-1 md:order-3 md:justify-self-end">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => onOpenFriends('board')}
                aria-label={
                  incomingRequestCount > 0
                    ? `Friends (${incomingRequestCount} pending requests)`
                    : 'Friends leaderboard'
                }
                title="Friends"
                className="ui-press hit-target-44 relative inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--cc-ink-secondary)] hover:bg-[var(--cc-surface-subtle)] hover:text-[var(--cc-ink)] sm:h-10 sm:w-10"
              >
                <Users className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                {incomingRequestCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[var(--cc-copper)] ring-2 ring-[var(--cc-surface)]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onOpenFriends('account')}
                aria-label={`Account @${user.username}`}
                title={`@${user.username}`}
                className="ui-press inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--cc-ink)] hover:border-[var(--cc-border-strong)]"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--cc-primary)] font-mono-num text-[10px] font-bold uppercase text-[var(--cc-primary-ink)]">
                  {(user.displayName || user.username).slice(0, 1)}
                </span>
                <span className="hidden max-w-[84px] truncate lg:inline">
                  @{user.username}
                </span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="ui-press inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--cc-border-strong)] bg-[var(--cc-surface)] px-3 py-1 text-xs font-semibold text-[var(--cc-ink)] hover:border-[var(--cc-primary)] hover:text-[var(--cc-primary)]"
            >
              <LogIn className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Sign in</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenHowToPlay}
            aria-label="How to play"
            title="How to play"
            className="ui-press hit-target-44 inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--cc-ink-secondary)] hover:bg-[var(--cc-surface-subtle)] hover:text-[var(--cc-ink)] sm:h-10 sm:w-10"
          >
            <HelpCircle className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            aria-label="Player statistics"
            title="Statistics"
            className="ui-press hit-target-44 inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--cc-ink-secondary)] hover:bg-[var(--cc-surface-subtle)] hover:text-[var(--cc-ink)] sm:h-10 sm:w-10"
          >
            <BarChart3 className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute glass resonance audio' : 'Mute glass resonance audio'}
            aria-pressed={!muted}
            title={muted ? 'Sound off' : 'Sound on'}
            className="ui-press hit-target-44 inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--cc-ink-secondary)] hover:bg-[var(--cc-surface-subtle)] hover:text-[var(--cc-ink)] sm:h-10 sm:w-10"
          >
            {muted ? (
              <VolumeX className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Volume2 className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark obsidian lab theme' : 'Switch to light archival theme'}
            title={theme === 'light' ? 'Dark mode' : 'Light mode'}
            className="ui-press hit-target-44 inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--cc-ink-secondary)] hover:bg-[var(--cc-surface-subtle)] hover:text-[var(--cc-ink)] sm:h-10 sm:w-10"
          >
            {theme === 'light' ? (
              <Moon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Sun className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
