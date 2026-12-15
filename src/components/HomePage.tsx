import { useEffect, useId, useRef, useState } from 'react';
import {
  Archive,
  ArrowRight,
  BarChart3,
  Clock,
  Eye,
  FileText,
  Flame,
  FlaskConical,
  HelpCircle,
} from 'lucide-react';
import { getMsUntilNextDaily, ROUNDS_PER_EDITION } from '../data/puzzles';
import { playTickSound } from '../lib/audio';
import { getRankTier } from '../lib/scoring';
import type { DailyProgress, PlayerStats } from '../types/game';

export interface HomePageProps {
  editionNumber: number;
  dateKey: string;
  dailyProgress: DailyProgress;
  stats: PlayerStats;
  muted?: boolean;
  onStartDaily: () => void;
  onOpenArchive: () => void;
  onStartPractice: () => void;
  onOpenHowToPlay: () => void;
  onOpenSummary: () => void;
  onOpenStats?: () => void;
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

function formatEditionDate(dateKey: string): string {
  const parsed = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

const TUBE_X = 28;
const TUBE_W = 364;
const TUBE_Y = 22;
const TUBE_H = 46;
const MIN_BAND_PCT = 10;

const AMPOULE_SEGMENTS = [
  {
    id: 'ochre',
    fill: 'var(--cc-pigment-ochre)',
    ink: 'var(--cc-pigment-ochre-ink)',
  },
  {
    id: 'verdigris',
    fill: 'var(--cc-pigment-verdigris)',
    ink: 'var(--cc-pigment-verdigris-ink)',
  },
  {
    id: 'cinnabar',
    fill: 'var(--cc-pigment-cinnabar)',
    ink: 'var(--cc-pigment-cinnabar-ink)',
  },
] as const;

const AMPOULE_TICKS = [0, 25, 50, 75, 100] as const;

const AMPOULE_BUBBLES = [
  { frac: 0.16, cy: 54, r: 1.8, dur: '4.1s', delay: '0s' },
  { frac: 0.42, cy: 58, r: 1.5, dur: '3.6s', delay: '-1.3s' },
  { frac: 0.66, cy: 53, r: 2.0, dur: '4.7s', delay: '-2.2s' },
  { frac: 0.85, cy: 56, r: 1.4, dur: '3.9s', delay: '-0.8s' },
] as const;

function InteractiveLabAmpoule({ muted }: { muted: boolean }) {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [splits, setSplits] = useState<[number, number]>([50, 80]);
  const [draggingHandle, setDraggingHandle] = useState<0 | 1 | null>(null);
  const [hoveredHandle, setHoveredHandle] = useState<0 | 1 | null>(null);
  const [hasDragged, setHasDragged] = useState<boolean>(false);

  const pcts: [number, number, number] = [
    splits[0],
    splits[1] - splits[0],
    100 - splits[1],
  ];

  const updateHandle = (handleIdx: 0 | 1, rawPct: number) => {
    const rounded = Math.round(rawPct);
    setHasDragged(true);
    setSplits((prev) => {
      let next: [number, number];
      if (handleIdx === 0) {
        const clamped = Math.max(MIN_BAND_PCT, Math.min(prev[1] - MIN_BAND_PCT, rounded));
        next = [clamped, prev[1]];
      } else {
        const clamped = Math.max(prev[0] + MIN_BAND_PCT, Math.min(100 - MIN_BAND_PCT, rounded));
        next = [prev[0], clamped];
      }
      if (next[0] !== prev[0] || next[1] !== prev[1]) {
        playTickSound(muted);
      }
      return next;
    });
  };

  const clientXToPct = (clientX: number): number => {
    const svg = svgRef.current;
    if (!svg) return 50;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return 50;
    const viewX = ((clientX - rect.left) / rect.width) * 420;
    return ((viewX - TUBE_X) / TUBE_W) * 100;
  };

  const handlePointerDown = (handleIdx: 0 | 1, e: React.PointerEvent<SVGGElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingHandle(handleIdx);
    updateHandle(handleIdx, clientXToPct(e.clientX));
  };

  const handlePointerMove = (handleIdx: 0 | 1, e: React.PointerEvent<SVGGElement>) => {
    if (draggingHandle !== handleIdx) return;
    updateHandle(handleIdx, clientXToPct(e.clientX));
  };

  const handlePointerUp = () => {
    setDraggingHandle(null);
  };

  const handleKeyDown = (handleIdx: 0 | 1, e: React.KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? 5 : 1;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      updateHandle(handleIdx, splits[handleIdx] - step);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      updateHandle(handleIdx, splits[handleIdx] + step);
    }
  };

  const x1 = TUBE_X + (splits[0] / 100) * TUBE_W;
  const x2 = TUBE_X + (splits[1] / 100) * TUBE_W;
  const segRects = [
    { x: TUBE_X, w: x1 - TUBE_X, pct: pcts[0], ...AMPOULE_SEGMENTS[0] },
    { x: x1, w: x2 - x1, pct: pcts[1], ...AMPOULE_SEGMENTS[1] },
    { x: x2, w: TUBE_X + TUBE_W - x2, pct: pcts[2], ...AMPOULE_SEGMENTS[2] },
  ];

  const clipId = `${uid}-ampoule-clip`;
  const sheenId = `${uid}-ampoule-sheen`;

  return (
    <div
      className="ui-hero-reveal mt-6 flex w-full max-w-[448px] flex-col items-center sm:mt-7"
      style={{ '--hero-i': 3 } as React.CSSProperties}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 420 96"
        className="h-auto w-full select-none overflow-visible"
        role="group"
        aria-label="Interactive borosilicate calibration tube — slide the copper calipers to test mixing ratios"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={TUBE_X} y={TUBE_Y} width={TUBE_W} height={TUBE_H} rx="12" />
          </clipPath>
          <linearGradient id={sheenId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity="0.38" />
            <stop offset="28%" stopColor="white" stopOpacity="0.08" />
            <stop offset="76%" stopColor="black" stopOpacity="0" />
            <stop offset="100%" stopColor="black" stopOpacity="0.16" />
          </linearGradient>
        </defs>

        {/* Soft bench shadow beneath the glass tube */}
        <ellipse
          cx="210"
          cy={TUBE_Y + TUBE_H + 10}
          rx="168"
          ry="4.5"
          fill="var(--cc-ink)"
          fillOpacity="0.09"
        />

        {/* Turned brass left & right ampoule end-caps */}
        <rect
          x={TUBE_X - 10}
          y={TUBE_Y + 6}
          width="11"
          height={TUBE_H - 12}
          rx="3.5"
          fill="var(--cc-copper)"
          fillOpacity="0.92"
        />
        <line
          x1={TUBE_X - 6}
          y1={TUBE_Y + 9}
          x2={TUBE_X - 6}
          y2={TUBE_Y + TUBE_H - 9}
          stroke="white"
          strokeOpacity="0.32"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <rect
          x={TUBE_X + TUBE_W - 1}
          y={TUBE_Y + 6}
          width="11"
          height={TUBE_H - 12}
          rx="3.5"
          fill="var(--cc-copper)"
          fillOpacity="0.92"
        />
        <line
          x1={TUBE_X + TUBE_W + 4}
          y1={TUBE_Y + 9}
          x2={TUBE_X + TUBE_W + 4}
          y2={TUBE_Y + TUBE_H - 9}
          stroke="white"
          strokeOpacity="0.32"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Glass tube backdrop */}
        <rect
          x={TUBE_X}
          y={TUBE_Y}
          width={TUBE_W}
          height={TUBE_H}
          rx="12"
          fill="var(--cc-glass-bg)"
        />

        {/* Live calibrated liquid chambers */}
        <g clipPath={`url(#${clipId})`}>
          {segRects.map((seg) => (
            <g key={seg.id}>
              <rect
                x={seg.x}
                y={TUBE_Y}
                width={seg.w + 0.5}
                height={TUBE_H}
                fill={seg.fill}
              />
              {seg.w >= 34 && (
                <text
                  x={seg.x + seg.w / 2}
                  y={TUBE_Y + TUBE_H / 2 + 4.5}
                  textAnchor="middle"
                  fill={seg.ink}
                  fontSize="12"
                  fontWeight="600"
                  className="font-mono-num pointer-events-none"
                >
                  {seg.pct}%
                </text>
              )}
            </g>
          ))}

          {/* Gentle rising micro-bubbles inside the liquid */}
          {AMPOULE_BUBBLES.map((b, i) => (
            <circle
              key={i}
              cx={TUBE_X + TUBE_W * b.frac}
              cy={b.cy}
              r={b.r}
              fill="white"
              fillOpacity="0.48"
              className="cc-bubble-rise pointer-events-none"
              style={
                {
                  '--cc-bubble-dur': b.dur,
                  '--cc-bubble-delay': b.delay,
                } as React.CSSProperties
              }
            />
          ))}

          {/* Cylindrical borosilicate glass sheen */}
          <rect
            x={TUBE_X}
            y={TUBE_Y}
            width={TUBE_W}
            height={TUBE_H}
            fill={`url(#${sheenId})`}
            pointerEvents="none"
          />
          <line
            x1={TUBE_X + 12}
            y1={TUBE_Y + 5.5}
            x2={TUBE_X + TUBE_W - 12}
            y2={TUBE_Y + 5.5}
            stroke="var(--cc-glass-spec)"
            strokeWidth="2.2"
            strokeLinecap="round"
            pointerEvents="none"
          />
        </g>

        {/* Borosilicate outer glass perimeter */}
        <rect
          x={TUBE_X}
          y={TUBE_Y}
          width={TUBE_W}
          height={TUBE_H}
          rx="12"
          fill="none"
          stroke="var(--cc-glass-rim)"
          strokeWidth="2"
          pointerEvents="none"
        />

        {/* Two draggable copper caliper dividers */}
        {([0, 1] as const).map((idx) => {
          const cx = idx === 0 ? x1 : x2;
          const isDragging = draggingHandle === idx;
          const isActive = isDragging || hoveredHandle === idx;
          const pillY = TUBE_Y - 12;
          return (
            <g
              key={idx}
              role="slider"
              tabIndex={0}
              aria-label={`Calibration divider ${idx + 1} — drag left or right`}
              aria-valuemin={idx === 0 ? MIN_BAND_PCT : splits[0] + MIN_BAND_PCT}
              aria-valuemax={idx === 0 ? splits[1] - MIN_BAND_PCT : 100 - MIN_BAND_PCT}
              aria-valuenow={splits[idx]}
              onPointerDown={(e) => handlePointerDown(idx, e)}
              onPointerMove={(e) => handlePointerMove(idx, e)}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setHoveredHandle(idx);
              }}
              onPointerLeave={() =>
                setHoveredHandle((prev) => (prev === idx ? null : prev))
              }
              onKeyDown={(e) => handleKeyDown(idx, e)}
              className={
                isDragging
                  ? 'cursor-grabbing outline-none'
                  : 'cursor-ew-resize outline-none'
              }
              style={{ touchAction: 'none' }}
            >
              {/* Generous 36px invisible hit column */}
              <rect
                x={cx - 18}
                y={TUBE_Y - 22}
                width="36"
                height={TUBE_H + 34}
                fill="transparent"
              />
              {/* Precision vertical hairline */}
              <line
                x1={cx}
                y1={TUBE_Y - 2}
                x2={cx}
                y2={TUBE_Y + TUBE_H + 4}
                stroke="var(--cc-copper)"
                strokeWidth={isActive ? 2.5 : 1.9}
                strokeLinecap="round"
              />
              {/* Active focus glow ring behind knob */}
              {isActive && (
                <rect
                  x={cx - 13}
                  y={pillY - 9}
                  width="26"
                  height="18"
                  rx="6.5"
                  fill="var(--cc-copper)"
                  fillOpacity="0.22"
                />
              )}
              {/* Top knurled copper caliper thumb pill (echoes gameplay vessel calipers) */}
              <rect
                x={cx - 10.5}
                y={pillY - 7}
                width="21"
                height="14"
                rx="5"
                fill="var(--cc-copper)"
                stroke="var(--cc-surface)"
                strokeWidth="1.5"
              />
              {/* Crisp left/right chevron grip ticks */}
              <path
                d={`M ${cx - 3.2} ${pillY - 2.6} L ${cx - 5.8} ${pillY} L ${cx - 3.2} ${pillY + 2.6} M ${cx + 3.2} ${pillY - 2.6} L ${cx + 5.8} ${pillY} L ${cx + 3.2} ${pillY + 2.6}`}
                fill="none"
                stroke="var(--cc-primary-ink)"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Bottom copper foot pin */}
              <circle
                cx={cx}
                cy={TUBE_Y + TUBE_H + 5}
                r={isActive ? 3.2 : 2.6}
                fill="var(--cc-copper)"
              />
            </g>
          );
        })}

        {/* Etched calibration scale ticks below the ampoule */}
        {AMPOULE_TICKS.map((tick) => {
          const tx = TUBE_X + (tick / 100) * TUBE_W;
          return (
            <g key={tick} pointerEvents="none">
              <line
                x1={tx}
                y1={TUBE_Y + TUBE_H + 8}
                x2={tx}
                y2={TUBE_Y + TUBE_H + 13}
                stroke="var(--cc-border-strong)"
                strokeWidth="1.15"
              />
              <text
                x={tx}
                y={TUBE_Y + TUBE_H + 24}
                textAnchor="middle"
                fill="var(--cc-muted)"
                fontSize="9.5"
                className="font-mono-num"
              >
                {tick}%
              </text>
            </g>
          );
        })}
      </svg>
      <p className="mt-1 font-mono-num text-[11px] text-[var(--cc-muted)]">
        {hasDragged
          ? 'Layers always balance to 100%'
          : 'Try sliding the copper calipers above'}
      </p>
    </div>
  );
}

export function HomePage({
  editionNumber,
  dateKey,
  dailyProgress,
  stats,
  muted = false,
  onStartDaily,
  onOpenArchive,
  onStartPractice,
  onOpenHowToPlay,
  onOpenSummary,
  onOpenStats,
}: HomePageProps) {
  const formattedDate = formatEditionDate(dateKey);
  const completedCount = Object.keys(dailyProgress.results).length;
  const isCompleted =
    dailyProgress.completed || completedCount >= ROUNDS_PER_EDITION;
  const maxScore = ROUNDS_PER_EDITION * 100;
  const completedRank = isCompleted
    ? getRankTier(dailyProgress.totalScore, maxScore)
    : null;
  const [countdown, setCountdown] = useState(() =>
    formatCountdown(getMsUntilNextDaily()),
  );

  useEffect(() => {
    if (!isCompleted) return;
    setCountdown(formatCountdown(getMsUntilNextDaily()));
    const timer = window.setInterval(() => {
      setCountdown(formatCountdown(getMsUntilNextDaily()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isCompleted]);

  return (
    <main className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 pt-4 pb-10 sm:px-6 sm:pt-6 sm:pb-16">
      {/* Subtle warm focal studio halo behind the hero centerpiece */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 mx-auto h-[420px] w-full max-w-[680px] -translate-y-[54%] rounded-full"
        style={{ background: 'var(--cc-vessel-halo)' }}
      />

      <section
        aria-labelledby="home-hero-heading"
        className="flex w-full max-w-2xl flex-col items-center text-center"
      >
        {/* Engraved Apothecary Crest & Edition Stamp (unboxed, Farflung/Krillion spirit) */}
        <div
          className="ui-hero-reveal flex flex-wrap items-center justify-center gap-3 font-mono-num text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--cc-ink-secondary)] sm:text-xs"
          style={{ '--hero-i': 0 } as React.CSSProperties}
        >
          <span
            aria-hidden="true"
            className="hidden h-px w-8 bg-[var(--cc-border-strong)] sm:inline-block"
          />
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 rotate-45 bg-[var(--cc-copper)]"
            />
            <span>
              No. {String(editionNumber).padStart(2, '0')} · {formattedDate}
            </span>
          </span>
          {stats.currentStreak > 0 && (
            <>
              <span aria-hidden="true" className="text-[var(--cc-border-strong)]">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-[var(--cc-copper-ink)]">
                <Flame
                  className="h-3.5 w-3.5 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{stats.currentStreak}d streak</span>
              </span>
            </>
          )}
          <span
            aria-hidden="true"
            className="hidden h-px w-8 bg-[var(--cc-border-strong)] sm:inline-block"
          />
        </div>

        {/* Centered Monumental Editorial Headline */}
        <h1
          id="home-hero-heading"
          className="ui-hero-reveal mt-3.5 font-display text-[42px] font-medium leading-[1.04] text-[var(--cc-ink)] [text-wrap:balance] sm:mt-4 sm:text-[58px] lg:text-[66px]"
          style={{ '--hero-i': 1 } as React.CSSProperties}
        >
          What is the world{' '}
          <span className="text-[var(--cc-copper-ink)]">really</span> made of?
        </h1>

        {/* Krillion / Farflung-style naked monospace rule line floating straight on the canvas */}
        <p
          className="ui-hero-reveal mt-4 font-mono-num text-[12px] tracking-[0.015em] text-[var(--cc-ink-secondary)] [text-wrap:pretty] sm:text-[13px]"
          style={{ '--hero-i': 2 } as React.CSSProperties}
        >
          {ROUNDS_PER_EDITION} daily specimens. Drag, nudge, or type to mix. Closer ratios score higher.
        </p>

        {/* Completed Daily Summary Stamp (score + rank + next edition countdown) */}
        {isCompleted && completedRank && (
          <div
            className="ui-hero-reveal mt-3.5 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface)]/88 px-4 py-1.5 text-xs shadow-xs backdrop-blur-md"
            style={{ '--hero-i': 2.5 } as React.CSSProperties}
          >
            <span className="font-mono-num font-bold text-[var(--cc-ink)]">
              {dailyProgress.totalScore}/{maxScore}
            </span>
            <span aria-hidden="true" className="text-[var(--cc-border-strong)]">
              ·
            </span>
            <span className="font-semibold text-[var(--cc-copper-ink)]">
              {completedRank}
            </span>
            <span aria-hidden="true" className="text-[var(--cc-border-strong)]">
              ·
            </span>
            <span className="inline-flex items-center gap-1 font-mono-num text-[var(--cc-ink-secondary)]">
              <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Next in {countdown}</span>
            </span>
          </div>
        )}

        {/* Spoiler-free engraved progress markers if mid-way through today */}
        {completedCount > 0 && !isCompleted && (
          <ol
            aria-label={`Daily progress: ${completedCount} of ${ROUNDS_PER_EDITION} specimens completed`}
            className="ui-hero-reveal mt-3.5 flex items-center justify-center gap-2"
            style={{ '--hero-i': 2.5 } as React.CSSProperties}
          >
            {Array.from({ length: ROUNDS_PER_EDITION }, (_, idx) => {
              const isDone = Boolean(dailyProgress.results[idx]);
              const isCurrent = !isDone && idx === dailyProgress.currentRound;
              return (
                <li
                  key={idx}
                  aria-label={`Specimen ${idx + 1}: ${isDone ? 'completed' : isCurrent ? 'in progress' : 'unopened'}`}
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-[6px] border font-mono-num text-[11px] font-semibold transition-colors ${
                    isDone
                      ? 'border-[var(--cc-primary)] bg-[var(--cc-primary)] text-[var(--cc-primary-ink)]'
                      : isCurrent
                        ? 'border-[var(--cc-copper)] bg-[var(--cc-copper-soft)] text-[var(--cc-ink)]'
                        : 'border-[var(--cc-border-strong)]/70 bg-transparent text-[var(--cc-muted)]'
                  }`}
                >
                  {idx + 1}
                </li>
              );
            })}
          </ol>
        )}

        {/* Signature Original Centerpiece: Live Interactive Calibration Ampoule */}
        <InteractiveLabAmpoule muted={muted} />

        {/* Primary Action Pair: Start + How to Play before completion; Report + Inspect Rounds after */}
        <div
          className="ui-hero-reveal mt-6 flex w-full max-w-[304px] flex-col items-stretch justify-center gap-3 sm:mt-7 sm:w-auto sm:max-w-none sm:flex-row sm:items-center"
          style={{ '--hero-i': 4 } as React.CSSProperties}
        >
          {isCompleted ? (
            <>
              <button
                type="button"
                onClick={onOpenSummary}
                className="cc-key-primary group inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-[10px] ps-6 pe-5 py-3 text-[15px] font-semibold sm:w-auto"
              >
                <FileText
                  className="h-[18px] w-[18px] shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>View Today&apos;s Report</span>
              </button>

              <button
                type="button"
                onClick={onStartDaily}
                className="cc-key-secondary group inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[10px] px-5 py-3 text-[14px] font-semibold backdrop-blur-md sm:w-auto sm:text-[15px]"
              >
                <Eye
                  className="h-[17px] w-[17px] shrink-0 text-[var(--cc-copper-ink)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Inspect Rounds</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onStartDaily}
                className="cc-key-primary group inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-[10px] ps-7 pe-6 py-3 text-[15px] font-semibold sm:w-auto"
              >
                <span>
                  {completedCount > 0
                    ? `Continue Daily (${completedCount}/${ROUNDS_PER_EDITION})`
                    : 'Start Daily Concoct'}
                </span>
                <ArrowRight
                  className="ui-arrow-nudge h-[18px] w-[18px] shrink-0"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={onOpenHowToPlay}
                className="cc-key-secondary group inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[10px] px-5 py-3 text-[14px] font-semibold backdrop-blur-md sm:w-auto sm:text-[15px]"
              >
                <HelpCircle
                  className="h-[17px] w-[17px] shrink-0 text-[var(--cc-copper-ink)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>How to Play</span>
              </button>
            </>
          )}
        </div>

        {/* Quiet Unboxed Secondary Doors (demoted below the primary key pair) */}
        <div
          className="ui-hero-reveal mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono-num text-xs font-medium text-[var(--cc-ink-secondary)] sm:mt-6"
          style={{ '--hero-i': 5 } as React.CSSProperties}
        >
          <button
            type="button"
            onClick={onOpenArchive}
            className="ui-press inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] px-2 underline-offset-4 hover:text-[var(--cc-ink)] hover:underline"
          >
            <Archive className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Archive</span>
          </button>

          <span aria-hidden="true" className="h-3.5 w-px bg-[var(--cc-border-strong)]/70" />

          <button
            type="button"
            onClick={onStartPractice}
            className="ui-press inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] px-2 underline-offset-4 hover:text-[var(--cc-ink)] hover:underline"
          >
            <FlaskConical
              className="h-3.5 w-3.5 shrink-0 text-[var(--cc-primary)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Practice Lab</span>
          </button>

          {onOpenStats && (
            <>
              <span aria-hidden="true" className="h-3.5 w-px bg-[var(--cc-border-strong)]/70" />
              <button
                type="button"
                onClick={onOpenStats}
                className="ui-press inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] px-2 underline-offset-4 hover:text-[var(--cc-ink)] hover:underline"
              >
                <BarChart3
                  className="h-3.5 w-3.5 shrink-0 text-[var(--cc-copper-ink)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Stats</span>
              </button>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
