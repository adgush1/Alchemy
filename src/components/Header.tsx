import { BarChart3, HelpCircle, Menu, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import type { GameMode, ThemeMode } from '../types/game';

export interface HeaderProps {
  screen: 'home' | 'play';
  mode: GameMode;
  editionNumber: number;
  dateKey: string;
  muted: boolean;
  theme: ThemeMode;
  incomingRequestCount: number;
  onGoHome: () => void;
  onOpenHowToPlay: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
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
  incomingRequestCount,
  onGoHome,
  onOpenHowToPlay,
  onOpenStats,
  onOpenSettings,
  onToggleMute,
  onToggleTheme,
}: HeaderProps) {
  const formattedDate = formatDisplayDate(dateKey);
  const paddedEdition = String(editionNumber).padStart(2, '0');

  const metaLabel =
    mode === 'daily'
      ? `No. ${paddedEdition} · ${formattedDate}`
      : mode === 'archive'
        ? `Archive · No. ${paddedEdition}`
        : 'Practice Lab';

  const compactMetaLabel =
    mode === 'daily'
      ? `No. ${paddedEdition}`
      : mode === 'archive'
        ? `Arc. ${paddedEdition}`
        : 'Practice';

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md transition-[background-color,border-color] duration-200 ${
        screen === 'home'
          ? 'border-[var(--cc-border)]/55 bg-[var(--cc-surface)]/58'
          : 'border-[var(--cc-border)] bg-[var(--cc-surface)]/78'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-1.5 sm:gap-3 sm:px-6 sm:py-2">
        {/* Brand mark + wordmark button (returns to Home) + inline edition metadata */}
        <div className="flex min-w-0 items-center gap-1.5 min-[400px]:gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onGoHome}
            aria-label="Concoct home"
            className="ui-press group -ml-1.5 inline-flex min-h-[40px] items-center gap-2 rounded-[10px] px-1.5 py-1 text-left sm:gap-2.5 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--cc-surface-subtle)]/80"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="cc-flask-tilt h-6 w-6 shrink-0 text-[var(--cc-ink)] min-[400px]:h-7 min-[400px]:w-7"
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

            <span className="font-display text-[17px] font-semibold text-[var(--cc-ink)] min-[400px]:text-xl sm:text-[22px]">
              Concoct
            </span>
          </button>

          {screen === 'play' && (
            <>
              <span
                aria-hidden="true"
                className="hidden h-4 w-px bg-[var(--cc-border-strong)]/60 sm:inline-block"
              />
              <span
                className="hidden truncate font-mono-num text-xs font-medium text-[var(--cc-ink-secondary)] sm:inline"
                title={metaLabel}
              >
                {metaLabel}
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full border border-[var(--cc-border)]/80 bg-[var(--cc-surface-subtle)]/75 px-1.5 py-0.5 font-mono-num text-[10.5px] font-medium text-[var(--cc-ink-secondary)] min-[400px]:px-2 min-[400px]:text-[11px] sm:hidden">
                {compactMetaLabel}
              </span>
            </>
          )}
        </div>

        {/* Streamlined utility bar: Help, Stats (desktop), Sound, Theme, Menu */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {screen === 'play' && (
            <button
              type="button"
              onClick={onOpenHowToPlay}
              aria-label="How to play"
              title="How to play"
              className="ui-press hit-target-44 inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-[var(--cc-border)]/80 bg-[var(--cc-surface)]/75 text-[var(--cc-ink-secondary)] hover:border-[var(--cc-copper)] hover:text-[var(--cc-copper-ink)] min-[400px]:h-9 min-[400px]:w-9 min-[400px]:rounded-[10px]"
            >
              <HelpCircle className="h-[16px] w-[16px] shrink-0 min-[400px]:h-[17px] min-[400px]:w-[17px] sm:h-[18px] sm:w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenStats}
            aria-label="Statistics and streaks"
            title="Statistics"
            className="ui-press hit-target-44 hidden h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--cc-border)]/80 bg-[var(--cc-surface)]/75 text-[var(--cc-ink-secondary)] hover:border-[var(--cc-border-strong)] hover:text-[var(--cc-ink)] sm:inline-flex"
          >
            <BarChart3 className="h-[17px] w-[17px] shrink-0 sm:h-[18px] sm:w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute glass resonance audio' : 'Mute glass resonance audio'}
            aria-pressed={!muted}
            title={muted ? 'Sound off' : 'Sound on'}
            className="ui-press hit-target-44 inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-[var(--cc-border)]/80 bg-[var(--cc-surface)]/75 text-[var(--cc-ink-secondary)] hover:border-[var(--cc-border-strong)] hover:text-[var(--cc-ink)] min-[400px]:h-9 min-[400px]:w-9 min-[400px]:rounded-[10px]"
          >
            {muted ? (
              <VolumeX className="h-[16px] w-[16px] shrink-0 min-[400px]:h-[17px] min-[400px]:w-[17px] sm:h-[18px] sm:w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Volume2 className="h-[16px] w-[16px] shrink-0 min-[400px]:h-[17px] min-[400px]:w-[17px] sm:h-[18px] sm:w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark obsidian lab theme' : 'Switch to light archival theme'}
            title={theme === 'light' ? 'Dark mode' : 'Light mode'}
            className="ui-press hit-target-44 inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-[var(--cc-border)]/80 bg-[var(--cc-surface)]/75 text-[var(--cc-ink-secondary)] hover:border-[var(--cc-border-strong)] hover:text-[var(--cc-ink)] min-[400px]:h-9 min-[400px]:w-9 min-[400px]:rounded-[10px]"
          >
            {theme === 'light' ? (
              <Moon className="h-[16px] w-[16px] shrink-0 min-[400px]:h-[17px] min-[400px]:w-[17px] sm:h-[18px] sm:w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Sun className="h-[16px] w-[16px] shrink-0 min-[400px]:h-[17px] min-[400px]:w-[17px] sm:h-[18px] sm:w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={
              incomingRequestCount > 0
                ? `Menu (${incomingRequestCount} friend requests)`
                : 'Menu: profile, stats, archive and settings'
            }
            title="Menu"
            className="ui-press hit-target-44 relative inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-[var(--cc-border)]/80 bg-[var(--cc-surface)]/75 text-[var(--cc-ink-secondary)] hover:border-[var(--cc-border-strong)] hover:text-[var(--cc-ink)] min-[400px]:h-9 min-[400px]:w-9 min-[400px]:rounded-[10px]"
          >
            <Menu className="h-[16px] w-[16px] shrink-0 min-[400px]:h-[17px] min-[400px]:w-[17px] sm:h-[18px] sm:w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            {incomingRequestCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[var(--cc-copper)] ring-2 ring-[var(--cc-surface)]" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
