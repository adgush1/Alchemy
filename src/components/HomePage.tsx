import { useId } from 'react';
import {
  Archive,
  ArrowRight,
  Calendar,
  FileText,
  Flame,
  FlaskConical,
  HelpCircle,
} from 'lucide-react';
import { ROUNDS_PER_EDITION } from '../data/puzzles';
import type { DailyProgress, PlayerStats } from '../types/game';

export interface HomePageProps {
  editionNumber: number;
  dateKey: string;
  dailyProgress: DailyProgress;
  stats: PlayerStats;
  onStartDaily: () => void;
  onOpenArchive: () => void;
  onStartPractice: () => void;
  onOpenHowToPlay: () => void;
  onOpenSummary: () => void;
}

function formatEditionDate(dateKey: string): string {
  const parsed = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

const SHOWCASE_BANDS = [
  {
    id: 'band-1',
    pct: 56,
    yTop: 62,
    height: 150,
    fill: 'var(--cc-pigment-ochre)',
    ink: 'var(--cc-pigment-ochre-ink)',
    waveDur: '7.2s',
    waveDelay: '0s',
  },
  {
    id: 'band-2',
    pct: 19,
    yTop: 212,
    height: 51,
    fill: 'var(--cc-pigment-verdigris)',
    ink: 'var(--cc-pigment-verdigris-ink)',
    waveDur: '5.8s',
    waveDelay: '-1.4s',
  },
  {
    id: 'band-3',
    pct: 13,
    yTop: 263,
    height: 35,
    fill: 'var(--cc-pigment-cinnabar)',
    ink: 'var(--cc-pigment-cinnabar-ink)',
    waveDur: '6.4s',
    waveDelay: '-2.6s',
  },
  {
    id: 'band-4',
    pct: 12,
    yTop: 298,
    height: 36,
    fill: 'var(--cc-pigment-plum)',
    ink: 'var(--cc-pigment-plum-ink)',
    waveDur: '5.2s',
    waveDelay: '-0.8s',
  },
] as const;

const SHOWCASE_TICKS = [0, 25, 50, 75, 100] as const;

const MICRO_BUBBLES = [
  { cx: 118, cy: 295, r: 2.2, dur: '4.4s', delay: '0s' },
  { cx: 146, cy: 254, r: 1.7, dur: '3.8s', delay: '-1.2s' },
  { cx: 162, cy: 192, r: 2.5, dur: '4.9s', delay: '-2.1s' },
  { cx: 129, cy: 158, r: 1.6, dur: '3.6s', delay: '-0.7s' },
  { cx: 154, cy: 124, r: 2.0, dur: '4.2s', delay: '-2.9s' },
] as const;

function buildSurfaceWavePaths(
  xStart: number,
  period: number,
  periods: number,
  centerY: number,
  ctrlAmp: number,
  bottomY: number,
): { curve: string; fill: string } {
  const half = period / 2;
  const qx = xStart + period / 4;
  const segments = [
    `M ${xStart} ${centerY}`,
    `Q ${qx} ${centerY - ctrlAmp}, ${xStart + half} ${centerY}`,
  ];
  for (let k = 2; k <= periods * 2; k += 1) {
    segments.push(`T ${xStart + k * half} ${centerY}`);
  }
  const curve = segments.join(' ');
  const xEnd = xStart + periods * period;
  return {
    curve,
    fill: `${curve} L ${xEnd} ${bottomY} L ${xStart} ${bottomY} Z`,
  };
}

function HeroDisplayVessel() {
  const uid = useId().replace(/:/g, '');
  const clipId = `${uid}-flask-clip`;
  const sheenId = `${uid}-glass-sheen`;

  const frontWave = buildSurfaceWavePaths(76 - 140, 140, 3, 64.5, 8.4, 76);

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox="0 0 280 364"
        className="h-auto w-full max-w-[270px] sm:max-w-[290px]"
        role="img"
        aria-label="Graduated apothecary vessel holding four botanical liquid layers at 56%, 19%, 13%, and 12%"
      >
        <defs>
          <style>{`
            @keyframes cc-hero-slosh-${uid} {
              0% {
                transform: translateX(0px);
              }
              100% {
                transform: translateX(140px);
              }
            }
            .cc-hero-slosh-${uid} {
              animation: cc-hero-slosh-${uid} 3.8s linear infinite;
              will-change: transform;
            }
            @media (prefers-reduced-motion: reduce) {
              .cc-hero-slosh-${uid} {
                animation: none;
              }
            }
          `}</style>
          <clipPath id={clipId}>
            <rect x="76" y="54" width="128" height="276" rx="18" />
          </clipPath>
          <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="white" stopOpacity="0.28" />
            <stop offset="18%" stopColor="white" stopOpacity="0.06" />
            <stop offset="82%" stopColor="white" stopOpacity="0" />
            <stop offset="100%" stopColor="white" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {/* Subtle drafting base shadow */}
        <ellipse
          cx="140"
          cy="342"
          rx="62"
          ry="7"
          fill="var(--cc-ink)"
          fillOpacity="0.08"
        />

        {/* Vessel outer collar & borosilicate neck */}
        <rect
          x="104"
          y="22"
          width="72"
          height="10"
          rx="4"
          fill="var(--cc-copper)"
          fillOpacity="0.9"
        />
        <path
          d="M112 32 V54 H168 V32"
          fill="var(--cc-glass-bg)"
          stroke="var(--cc-glass-rim)"
          strokeWidth="1.75"
        />

        {/* Glass vessel cavity background */}
        <rect
          x="76"
          y="54"
          width="128"
          height="276"
          rx="18"
          fill="var(--cc-glass-bg)"
        />

        {/* Undulating botanical pigment bands inside vessel */}
        <g clipPath={`url(#${clipId})`}>
          {SHOWCASE_BANDS.map((band, idx) => (
            <g key={band.id}>
              <rect
                x="70"
                y={idx === 0 ? band.yTop + 7 : band.yTop}
                width="140"
                height={idx === 0 ? band.height + 3 : band.height + 10}
                fill={band.fill}
              />
              {/* Single sloshing liquid surface on top band; subtle breathing dividers below */}
              {idx === 0 ? (
                <g aria-hidden="true" pointerEvents="none">
                  <g className={`cc-hero-slosh-${uid}`}>
                    <path d={frontWave.fill} fill={band.fill} />
                    <path
                      d={frontWave.curve}
                      fill="none"
                      stroke="white"
                      strokeOpacity={0.62}
                      strokeWidth="1.4"
                    />
                    <path
                      d={frontWave.curve}
                      fill="none"
                      stroke={band.ink}
                      strokeOpacity={0.16}
                      strokeWidth="0.8"
                    />
                  </g>
                </g>
              ) : (
                <path
                  d={`M 60 ${band.yTop} Q 95 ${band.yTop - 5}, 130 ${band.yTop} T 200 ${band.yTop} T 270 ${band.yTop} L 270 ${band.yTop + 14} L 60 ${band.yTop + 14} Z`}
                  fill={band.fill}
                  className="cc-wave-breath"
                  style={
                    {
                      '--cc-wave-dur': band.waveDur,
                      '--cc-wave-delay': band.waveDelay,
                    } as React.CSSProperties
                  }
                />
              )}
              {idx > 0 && (
                <line
                  x1="76"
                  y1={band.yTop}
                  x2="204"
                  y2={band.yTop}
                  stroke="var(--cc-surface)"
                  strokeOpacity="0.4"
                  strokeWidth="1"
                />
              )}
              <text
                x="140"
                y={band.yTop + band.height / 2 + 4}
                textAnchor="middle"
                fill={band.ink}
                fontSize="12"
                fontWeight="600"
                className="font-mono-num"
                opacity="0.92"
              >
                {band.pct}%
              </text>
            </g>
          ))}

          {/* Rising micro-bubbles */}
          {MICRO_BUBBLES.map((b, i) => (
            <circle
              key={i}
              cx={b.cx}
              cy={b.cy}
              r={b.r}
              fill="white"
              fillOpacity="0.52"
              className="cc-bubble-rise"
              style={
                {
                  '--cc-bubble-dur': b.dur,
                  '--cc-bubble-delay': b.delay,
                } as React.CSSProperties
              }
            />
          ))}

          {/* Glass specular sheen */}
          <rect
            x="76"
            y="54"
            width="128"
            height="276"
            fill={`url(#${sheenId})`}
            pointerEvents="none"
          />
          <line
            x1="87"
            y1="68"
            x2="87"
            y2="314"
            stroke="var(--cc-glass-spec)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        {/* Borosilicate vessel perimeter */}
        <rect
          x="76"
          y="54"
          width="128"
          height="276"
          rx="18"
          fill="none"
          stroke="var(--cc-glass-rim)"
          strokeWidth="2"
        />

        {/* Copper caliper marker on primary meniscus */}
        <g>
          <line
            x1="68"
            y1="212"
            x2="214"
            y2="212"
            stroke="var(--cc-copper)"
            strokeWidth="2"
          />
          <circle cx="215" cy="212" r="5" fill="var(--cc-copper)" />
          <circle cx="215" cy="212" r="2" fill="var(--cc-surface)" />
        </g>

        {/* Left graduation ticks & mono labels */}
        {SHOWCASE_TICKS.map((tick) => {
          const y = 330 - (tick / 100) * 268;
          return (
            <g key={tick}>
              <line
                x1="64"
                y1={y}
                x2="73"
                y2={y}
                stroke="var(--cc-border-strong)"
                strokeWidth="1.25"
              />
              <text
                x="58"
                y={y + 3.5}
                textAnchor="end"
                fill="var(--cc-muted)"
                fontSize="10"
                className="font-mono-num"
              >
                {tick}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function HomePage({
  editionNumber,
  dateKey,
  dailyProgress,
  stats,
  onStartDaily,
  onOpenArchive,
  onStartPractice,
  onOpenHowToPlay,
  onOpenSummary,
}: HomePageProps) {
  const formattedDate = formatEditionDate(dateKey);
  const completedCount = Object.keys(dailyProgress.results).length;
  const isCompleted =
    dailyProgress.completed || completedCount >= ROUNDS_PER_EDITION;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-6 sm:px-6 sm:py-9">
      <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
        {/* Left column: Hero Copy, Spoiler-Free Status & Doors */}
        <section aria-labelledby="home-hero-heading" className="min-w-0">
          <h1
            id="home-hero-heading"
            className="font-display text-[40px] font-medium leading-[1.04] text-[var(--cc-ink)] [text-wrap:balance] sm:text-[52px] lg:text-[60px]"
          >
            What is the world really made of?
          </h1>

          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--cc-ink-secondary)] [text-wrap:pretty] sm:text-base">
            Pour and calibrate what everyday things are really made of. Drag the
            liquid layers to find the true balance.
          </p>

          {/* Translucent Edition metadata pill & Streak */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface)]/78 px-3.5 py-1.5 text-xs font-medium text-[var(--cc-ink-secondary)] backdrop-blur-md">
              <Calendar
                className="h-3.5 w-3.5 shrink-0 text-[var(--cc-copper)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="font-mono-num">
                Edition No. {editionNumber} · {formattedDate} ·{' '}
                {ROUNDS_PER_EDITION} Specimens
              </span>
            </span>

            {stats.currentStreak > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cc-copper)]/35 bg-[var(--cc-copper-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--cc-copper-ink)] backdrop-blur-md">
                <Flame
                  className="h-3.5 w-3.5 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="font-mono-num">
                  {stats.currentStreak} day streak
                </span>
              </span>
            )}
          </div>

          {/* Spoiler-free in-progress round pills (1..5, zero titles, zero icons) */}
          {completedCount > 0 && !isCompleted && (
            <div
              aria-label={`Daily progress: ${completedCount} of ${ROUNDS_PER_EDITION} specimens completed`}
              className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface)]/78 px-3 py-1.5 backdrop-blur-md"
            >
              <span className="font-mono-num text-xs font-medium text-[var(--cc-ink-secondary)]">
                Today
              </span>
              <ol className="flex items-center gap-1.5">
                {Array.from({ length: ROUNDS_PER_EDITION }, (_, idx) => {
                  const isDone = Boolean(dailyProgress.results[idx]);
                  const isCurrent = !isDone && idx === dailyProgress.currentRound;
                  return (
                    <li
                      key={idx}
                      aria-label={`Specimen ${idx + 1}: ${isDone ? 'completed' : isCurrent ? 'in progress' : 'unopened'}`}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full border font-mono-num text-[11px] font-semibold ${
                        isDone
                          ? 'border-[var(--cc-primary)] bg-[var(--cc-primary)] text-[var(--cc-primary-ink)]'
                          : isCurrent
                            ? 'border-[var(--cc-copper)] bg-[var(--cc-copper-soft)] text-[var(--cc-ink)]'
                            : 'border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/75 text-[var(--cc-ink-secondary)]'
                      }`}
                    >
                      {idx + 1}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Primary CTA */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {isCompleted ? (
              <>
                <button
                  type="button"
                  onClick={onOpenSummary}
                  className="ui-press inline-flex min-h-[52px] flex-1 items-center justify-center gap-2.5 rounded-full bg-[var(--cc-primary)] px-6 py-3 text-[15px] font-semibold text-[var(--cc-primary-ink)] shadow-md hover:bg-[var(--cc-primary-hover)] sm:flex-initial"
                >
                  <FileText
                    className="h-[18px] w-[18px] shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>View Today&apos;s Lab Report</span>
                </button>
                <button
                  type="button"
                  onClick={onStartDaily}
                  className="ui-press inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded-full border border-[var(--cc-border-strong)] bg-[var(--cc-surface)]/78 px-5 py-3 text-sm font-semibold text-[var(--cc-ink)] backdrop-blur-md hover:border-[var(--cc-ink)]"
                >
                  <span>Inspect Rounds</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onStartDaily}
                className="ui-press inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-[var(--cc-primary)] px-7 py-3 text-[15px] font-semibold text-[var(--cc-primary-ink)] shadow-md hover:bg-[var(--cc-primary-hover)] sm:w-auto"
              >
                <span>
                  {completedCount > 0
                    ? `Continue Daily (${completedCount}/${ROUNDS_PER_EDITION})`
                    : 'Start Daily Concoct'}
                </span>
                <ArrowRight
                  className="h-[18px] w-[18px] shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          {/* Secondary Actions Row */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenArchive}
              className="ui-press inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface)]/78 px-4 py-2 text-xs font-semibold text-[var(--cc-ink)] backdrop-blur-md hover:border-[var(--cc-border-strong)] sm:text-[13px]"
            >
              <Archive
                className="h-4 w-4 shrink-0 text-[var(--cc-ink-secondary)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Archive</span>
            </button>

            <button
              type="button"
              onClick={onStartPractice}
              className="ui-press inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface)]/78 px-4 py-2 text-xs font-semibold text-[var(--cc-ink)] backdrop-blur-md hover:border-[var(--cc-border-strong)] sm:text-[13px]"
            >
              <FlaskConical
                className="h-4 w-4 shrink-0 text-[var(--cc-primary)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Practice Lab</span>
            </button>

            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="ui-press inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface)]/78 px-4 py-2 text-xs font-semibold text-[var(--cc-ink-secondary)] backdrop-blur-md hover:border-[var(--cc-border-strong)] hover:text-[var(--cc-ink)] sm:text-[13px]"
            >
              <HelpCircle
                className="h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>How to Play</span>
            </button>
          </div>
        </section>

        {/* Right column: Floating Hero Vessel over animated atelier with soft frosted pedestal halo & corner ticks */}
        <aside
          aria-label="Apothecary vessel preview"
          className="relative flex flex-col items-center justify-center px-6 py-6 sm:px-8 sm:py-8"
        >
          {/* Soft frosted pedestal halo so the animated scene breathes right behind the vessel */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-10 bottom-14 -z-10 rounded-full bg-[var(--cc-surface)]/32 blur-2xl"
          />

          {/* Fine corner register ticks */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 left-2 h-3.5 w-3.5 border-t border-l border-[var(--cc-border-strong)]/70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-2 h-3.5 w-3.5 border-t border-r border-[var(--cc-border-strong)]/70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2 h-3.5 w-3.5 border-b border-l border-[var(--cc-border-strong)]/70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 bottom-2 h-3.5 w-3.5 border-r border-b border-[var(--cc-border-strong)]/70"
          />

          <HeroDisplayVessel />

          <div className="mt-3 inline-flex items-center justify-center gap-2 rounded-full border border-[var(--cc-border)]/80 bg-[var(--cc-surface)]/72 px-4 py-1.5 text-center font-mono-num text-[11px] font-medium text-[var(--cc-ink-secondary)] backdrop-blur-md">
            <span>Daily</span>
            <span aria-hidden="true">·</span>
            <span>5 Specimens</span>
            <span aria-hidden="true">·</span>
            <span>Drag to Pour</span>
          </div>
        </aside>
      </div>
    </main>
  );
}
