import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronsUpDown,
  Lock,
  Minus,
  Plus,
  Unlock,
} from 'lucide-react';
import type { Ingredient, ThemeMode } from '../types/game';
import {
  resolvePuzzleVisuals,
  type MaterialTextureId,
  type ResolvedIngredientVisual,
} from '../lib/materialVisuals';
import {
  nudgeIngredient,
  redistributeLayers,
  setIngredientPercentage,
} from '../lib/scoring';
import { playCaliperGrab, playTickSound } from '../lib/audio';

export interface ConcoctVesselProps {
  ingredients: Ingredient[];
  guess: number[];
  actual?: number[];
  revealed: boolean;
  locked: boolean[];
  theme: ThemeMode;
  onChangeGuess: (next: number[]) => void;
  onToggleLock: (index: number) => void;
  onFirstInteract?: () => void;
  muted: boolean;
  hoveredIndex: number | null;
  onHoverIndex: (idx: number | null) => void;
  onActiveDividerChange?: (divider: number | null) => void;
  showDragCoach?: boolean;
  coachNudgePulse?: number;
  actionSlot?: React.ReactNode;
  afterActionSlot?: React.ReactNode;
}

interface StageGeometry {
  viewBoxW: number;
  viewBoxH: number;
  singleVesselW: number;
  twinVesselW: number;
  liquidTop: number;
  liquidBottom: number;
  liquidHeight: number;
  singleVesselX: number;
  leftVesselX: number;
  rightVesselX: number;
  caliperBaseOffset: number;
  caliperStep: number;
}

const DESKTOP_GEO: StageGeometry = {
  viewBoxW: 900,
  viewBoxH: 356,
  singleVesselW: 188,
  twinVesselW: 156,
  liquidTop: 22,
  liquidBottom: 312,
  liquidHeight: 290,
  singleVesselX: 356, // 356..544 dead-center (center 450 of 900)
  leftVesselX: 258, // 258..414
  rightVesselX: 486, // 486..642 (center 450 of 900)
  caliperBaseOffset: 30, // 574, 606, 638
  caliperStep: 32,
};

const MOBILE_GEO: StageGeometry = {
  viewBoxW: 360,
  viewBoxH: 264,
  singleVesselW: 162,
  twinVesselW: 118,
  liquidTop: 18,
  liquidBottom: 234,
  liquidHeight: 216,
  singleVesselX: 84, // 84..246
  leftVesselX: 50, // 50..168 (leaves clean left margin for 100% tick label)
  rightVesselX: 196, // 196..314
  caliperBaseOffset: 24, // 270, 295, 320 (inside 246..360)
  caliperStep: 25,
};

const MAJOR_TICKS = [0, 25, 50, 75, 100] as const;
const MINOR_TICKS = [10, 20, 30, 40, 60, 70, 80, 90] as const;

const MICRO_BUBBLE_SPECS = [
  { id: 'b1', xFrac: 0.22, yOffset: 26, r: 1.75, dur: '5.6s', delay: '0s' },
  { id: 'b2', xFrac: 0.74, yOffset: 48, r: 1.45, dur: '6.8s', delay: '-2.3s' },
  { id: 'b3', xFrac: 0.48, yOffset: 16, r: 2.0, dur: '7.4s', delay: '-4.2s' },
] as const;

interface WaveState {
  divider: number | null;
  c1: number;
  c2: number;
}

interface LayerGeometry {
  ing: Ingredient;
  pct: number;
  yTop: number;
  yBot: number;
  midY: number;
  path: string;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function arraysEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function getCumulativeValues(values: number[]): number[] {
  const out: number[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i += 1) {
    sum += values[i] ?? 0;
    out.push(sum);
  }
  return out;
}

/**
 * Distributes callout vertical centers so neighboring labels never overlap
 * even when multiple liquid layers are squeezed to 0%–5%.
 */
function computeSpacedCenters(
  idealYs: number[],
  minGap = 68,
  minY = 34,
  maxY = 310,
): number[] {
  const n = idealYs.length;
  if (n === 0) return [];
  if (n === 1) return [clamp(idealYs[0], minY, maxY)];

  const effectiveGap = Math.min(minGap, (maxY - minY) / (n - 1));
  const ys = idealYs.map((y) => clamp(y, minY, maxY));

  for (let i = 1; i < n; i += 1) {
    if (ys[i] < ys[i - 1] + effectiveGap) {
      ys[i] = ys[i - 1] + effectiveGap;
    }
  }

  if (ys[n - 1] > maxY) {
    ys[n - 1] = maxY;
  }
  for (let i = n - 2; i >= 0; i -= 1) {
    if (ys[i] > ys[i + 1] - effectiveGap) {
      ys[i] = ys[i + 1] - effectiveGap;
    }
  }

  if (ys[0] < minY) {
    ys[0] = minY;
    for (let i = 1; i < n; i += 1) {
      if (ys[i] < ys[i - 1] + effectiveGap) {
        ys[i] = ys[i - 1] + effectiveGap;
      }
    }
  }

  return ys;
}

function buildLayerPath(
  x0: number,
  w: number,
  yTop: number,
  yBot: number,
  topC1: number,
  topC2: number,
  botC1: number,
  botC2: number,
): string {
  const x1 = x0 + w;
  const dx1 = x0 + w * 0.33;
  const dx2 = x0 + w * 0.67;

  const topSegment =
    topC1 === 0 && topC2 === 0
      ? `M ${x0} ${yTop} L ${x1} ${yTop}`
      : `M ${x0} ${yTop} C ${dx1} ${yTop + topC1}, ${dx2} ${yTop + topC2}, ${x1} ${yTop}`;

  const botSegment =
    botC1 === 0 && botC2 === 0
      ? `L ${x0} ${yBot}`
      : `C ${dx2} ${yBot + botC2}, ${dx1} ${yBot + botC1}, ${x0} ${yBot}`;

  return `${topSegment} L ${x1} ${yBot} ${botSegment} Z`;
}

function buildDividerLinePath(
  x0: number,
  w: number,
  y: number,
  c1: number,
  c2: number,
): string {
  const x1 = x0 + w;
  if (c1 === 0 && c2 === 0) {
    return `M ${x0} ${y} L ${x1} ${y}`;
  }
  const dx1 = x0 + w * 0.33;
  const dx2 = x0 + w * 0.67;
  return `M ${x0} ${y} C ${dx1} ${y + c1}, ${dx2} ${y + c2}, ${x1} ${y}`;
}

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

function buildElbowLeaderPath(
  xStart: number,
  yStart: number,
  xElbow1: number,
  xElbow2: number,
  xEnd: number,
  yEnd: number,
): string {
  if (Math.abs(yStart - yEnd) < 1.5) {
    return `M ${xStart} ${yStart} L ${xEnd} ${yEnd}`;
  }
  return `M ${xStart} ${yStart} L ${xElbow1} ${yStart} L ${xElbow2} ${yEnd} L ${xEnd} ${yEnd}`;
}

function wrapVesselLabel(
  name: string,
  allowTwoLines: boolean,
  maxLine = 18,
): string[] {
  if (name.length <= maxLine) return [name];
  if (!allowTwoLines) {
    const words = name.split(' ');
    let out = '';
    for (const w of words) {
      const cand = out ? `${out} ${w}` : w;
      if (cand.length > maxLine - 1) break;
      out = cand;
    }
    return [out ? `${out}…` : `${name.slice(0, maxLine - 1)}…`];
  }
  const words = name.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxLine) {
      current = candidate;
    } else if (lines.length === 0) {
      if (current) lines.push(current);
      current = word;
    } else {
      const trimmed = current.slice(0, maxLine - 1).trimEnd();
      lines.push(`${trimmed}…`);
      current = '';
      break;
    }
  }
  if (current) {
    lines.push(
      current.length > maxLine ? `${current.slice(0, maxLine - 1)}…` : current,
    );
  }
  return lines.slice(0, 2);
}

function renderTextureContent(
  texture: MaterialTextureId,
  strokeInk: string,
): { width: number; height: number; content: React.ReactNode; transform?: string } {
  switch (texture) {
    case 'crystals':
      return {
        width: 20,
        height: 20,
        content: (
          <>
            <path
              d="M 7 3 L 10 6 L 7 9 L 4 6 Z"
              fill="none"
              stroke={strokeInk}
              strokeWidth="0.65"
            />
            <path
              d="M 15 12 L 17 14 L 15 16 L 13 14 Z"
              fill={strokeInk}
              fillOpacity="0.35"
            />
          </>
        ),
      };
    case 'cocoa-grain':
      return {
        width: 16,
        height: 16,
        content: (
          <>
            <circle cx="3.5" cy="4" r="0.8" fill={strokeInk} fillOpacity="0.65" />
            <circle cx="11.5" cy="3.5" r="0.55" fill={strokeInk} fillOpacity="0.65" />
            <circle cx="8" cy="10" r="0.85" fill={strokeInk} fillOpacity="0.65" />
            <circle cx="14" cy="13" r="0.6" fill={strokeInk} fillOpacity="0.65" />
            <circle cx="3" cy="13.5" r="0.55" fill={strokeInk} fillOpacity="0.65" />
          </>
        ),
      };
    case 'oil-droplets':
      return {
        width: 22,
        height: 22,
        content: (
          <>
            <circle cx="6" cy="6" r="2.1" fill="none" stroke={strokeInk} strokeWidth="0.65" />
            <circle cx="16.5" cy="14" r="1.5" fill={strokeInk} fillOpacity="0.35" />
            <circle cx="7.5" cy="17.5" r="0.9" fill={strokeInk} fillOpacity="0.35" />
            <circle cx="17" cy="4.5" r="1.05" fill="none" stroke={strokeInk} strokeWidth="0.65" />
          </>
        ),
      };
    case 'water-ripples':
      return {
        width: 32,
        height: 16,
        content: (
          <>
            <path
              d="M 0 5 Q 8 3.6, 16 5 T 32 5"
              fill="none"
              stroke={strokeInk}
              strokeWidth="0.65"
            />
            <path
              d="M 0 13 Q 8 11.6, 16 13 T 32 13"
              fill="none"
              stroke={strokeInk}
              strokeWidth="0.55"
              strokeOpacity="0.7"
            />
          </>
        ),
      };
    case 'leaf-veins':
      return {
        width: 20,
        height: 20,
        content: (
          <>
            <line x1="10" y1="0" x2="10" y2="20" stroke={strokeInk} strokeWidth="0.6" />
            <path d="M 10 5 L 16 1.5 M 10 12 L 4 8.5 M 10 17 L 16 13.5" stroke={strokeInk} strokeWidth="0.6" fill="none" />
          </>
        ),
      };
    case 'sesame-crumb':
      return {
        width: 22,
        height: 18,
        content: (
          <>
            <ellipse cx="5.5" cy="5" rx="1.3" ry="0.7" transform="rotate(-25 5.5 5)" fill={strokeInk} fillOpacity="0.7" />
            <ellipse cx="16.5" cy="12.5" rx="1.3" ry="0.7" transform="rotate(20 16.5 12.5)" fill={strokeInk} fillOpacity="0.7" />
            <circle cx="13" cy="4.5" r="0.6" fill={strokeInk} fillOpacity="0.7" />
            <circle cx="4.5" cy="14" r="0.55" fill={strokeInk} fillOpacity="0.7" />
          </>
        ),
      };
    case 'grill-char':
      return {
        width: 14,
        height: 14,
        transform: 'rotate(36)',
        content: (
          <line x1="0" y1="0" x2="0" y2="14" stroke={strokeInk} strokeWidth="1.1" />
        ),
      };
    case 'brushed-metal':
      return {
        width: 28,
        height: 10,
        content: (
          <>
            <line x1="0" y1="2.5" x2="17" y2="2.5" stroke={strokeInk} strokeWidth="0.6" />
            <line x1="9" y1="7.5" x2="28" y2="7.5" stroke={strokeInk} strokeWidth="0.6" />
          </>
        ),
      };
    case 'rubber-tread':
      return {
        width: 18,
        height: 14,
        content: (
          <path
            d="M 1 9 L 9 4.5 L 17 9"
            fill="none"
            stroke={strokeInk}
            strokeWidth="0.75"
            strokeLinecap="round"
          />
        ),
      };
    case 'brick-bond':
      return {
        width: 22,
        height: 14,
        content: (
          <path
            d="M 0 0 H 22 M 0 7 H 22 M 11 0 V 7 M 0 7 V 14 M 22 7 V 14"
            fill="none"
            stroke={strokeInk}
            strokeWidth="0.6"
          />
        ),
      };
    case 'cash-guilloche':
      return {
        width: 26,
        height: 16,
        content: (
          <>
            <path
              d="M 0 8 Q 6.5 4.5, 13 8 T 26 8"
              fill="none"
              stroke={strokeInk}
              strokeWidth="0.6"
            />
            <path
              d="M 0 8 Q 6.5 11.5, 13 8 T 26 8"
              fill="none"
              stroke={strokeInk}
              strokeWidth="0.5"
              strokeOpacity="0.65"
            />
          </>
        ),
      };
    case 'denim-twill':
      return {
        width: 8,
        height: 8,
        transform: 'rotate(45)',
        content: (
          <line x1="0" y1="0" x2="0" y2="8" stroke={strokeInk} strokeWidth="0.75" />
        ),
      };
    case 'wood-grain':
      return {
        width: 18,
        height: 28,
        content: (
          <>
            <path d="M 4.5 0 Q 6.5 14, 4.5 28" fill="none" stroke={strokeInk} strokeWidth="0.65" />
            <path d="M 13.5 0 Q 11.5 14, 13.5 28" fill="none" stroke={strokeInk} strokeWidth="0.55" />
          </>
        ),
      };
    case 'spark-grid':
      return {
        width: 20,
        height: 20,
        content: (
          <>
            <path d="M 0 10 H 20 M 10 0 V 20" fill="none" stroke={strokeInk} strokeWidth="0.45" strokeOpacity="0.55" />
            <circle cx="10" cy="10" r="0.85" fill={strokeInk} fillOpacity="0.75" />
          </>
        ),
      };
    case 'bubble-fizz':
      return {
        width: 20,
        height: 20,
        content: (
          <>
            <circle cx="5.5" cy="6" r="1.5" fill="none" stroke={strokeInk} strokeWidth="0.65" />
            <circle cx="14.5" cy="14" r="1.0" fill="none" stroke={strokeInk} strokeWidth="0.65" />
            <circle cx="14.5" cy="5" r="0.6" fill={strokeInk} fillOpacity="0.5" />
          </>
        ),
      };
    case 'cloud-wisp':
    default:
      return {
        width: 28,
        height: 16,
        content: (
          <path
            d="M 2 9 Q 9 5.5, 16 8.5 T 26 7.5"
            fill="none"
            stroke={strokeInk}
            strokeWidth="0.65"
            strokeLinecap="round"
          />
        ),
      };
  }
}

const MaterialPatternDefs: React.FC<{
  uid: string;
  visuals: ResolvedIngredientVisual[];
}> = ({ uid, visuals }) => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <defs>
      {visuals.map((v, idx) => {
        const tex = renderTextureContent(v.texture, v.patternInk);
        return (
          <React.Fragment key={`mat-def-${idx}`}>
            <linearGradient
              id={`${uid}-grad-${idx}`}
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor={v.fill} />
              <stop offset="100%" stopColor={v.fillBottom} />
            </linearGradient>
            <pattern
              id={`${uid}-tex-${idx}`}
              width={tex.width}
              height={tex.height}
              patternUnits="userSpaceOnUse"
              patternTransform={tex.transform}
            >
              {tex.content}
            </pattern>
          </React.Fragment>
        );
      })}
    </defs>
  </svg>
);

const PigmentDot: React.FC<{
  visual: ResolvedIngredientVisual;
  index: number;
  uid: string;
  size?: number;
}> = ({ visual, index, uid, size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 18 18"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect
      x="0.5"
      y="0.5"
      width="17"
      height="17"
      rx="5.5"
      fill={visual.fill}
    />
    <rect
      x="0.5"
      y="0.5"
      width="17"
      height="17"
      rx="5.5"
      fill={`url(#${uid}-tex-${index})`}
      fillOpacity={0.45}
    />
    <rect
      x="0.5"
      y="0.5"
      width="17"
      height="17"
      rx="5.5"
      fill="none"
      stroke="var(--cc-ink)"
      strokeOpacity="0.34"
    />
  </svg>
);

function getDeltaStyle(diff: number): {
  label: string;
  title: string;
  fg: string;
  bg: string;
  isExact: boolean;
} {
  if (diff === 0) {
    return {
      label: 'Spot on',
      title: 'Exact match with true composition',
      fg: 'var(--cc-success)',
      bg: 'var(--cc-success-bg)',
      isExact: true,
    };
  }

  const abs = Math.abs(diff);
  const label = diff > 0 ? `+${abs}%` : `−${abs}%`;
  const title =
    diff > 0
      ? `Guessed ${abs}% higher than true composition`
      : `Guessed ${abs}% lower than true composition`;

  if (abs <= 5) {
    return {
      label,
      title,
      fg: 'var(--cc-success)',
      bg: 'var(--cc-success-bg)',
      isExact: false,
    };
  }
  if (abs <= 12) {
    return {
      label,
      title,
      fg: 'var(--cc-warn)',
      bg: 'var(--cc-warn-bg)',
      isExact: false,
    };
  }
  return {
    label,
    title,
    fg: 'var(--cc-danger)',
    bg: 'var(--cc-danger-bg)',
    isExact: false,
  };
}

// MaterialPatternDefs & PigmentDot defined above

const LiquidSurfaceSlosh: React.FC<{
  uid: string;
  vesselX: number;
  surfaceY: number;
  visual: ResolvedIngredientVisual;
  dimmed: boolean;
  prefersReducedMotion: boolean;
}> = ({ uid, vesselX, surfaceY, visual, dimmed, prefersReducedMotion }) => {
  const wave = buildSurfaceWavePaths(
    vesselX - 180,
    180,
    3,
    surfaceY + 0.1,
    5.0,
    surfaceY + 3.8,
  );
  const animClass = prefersReducedMotion ? undefined : `cc-slosh-front-${uid}`;

  return (
    <g
      aria-hidden="true"
      pointerEvents="none"
      style={{
        opacity: dimmed ? 0.68 : 1,
        transition: prefersReducedMotion
          ? 'none'
          : 'opacity var(--ui-dur-fast) var(--ui-ease-out)',
      }}
    >
      <g className={animClass}>
        <path d={wave.fill} fill={visual.fill} />
        <path
          d={wave.curve}
          fill="none"
          stroke="white"
          strokeOpacity={0.5}
          strokeWidth="1.2"
        />
        <path
          d={wave.curve}
          fill="none"
          stroke={visual.fillBottom}
          strokeOpacity={0.2}
          strokeWidth="0.7"
        />
      </g>
    </g>
  );
};

const VesselBenchShadow: React.FC<{
  x: number;
  w: number;
  bottomY: number;
}> = ({ x, w, bottomY }) => (
  <g aria-hidden="true">
    <ellipse
      cx={x + w / 2}
      cy={bottomY + 10}
      rx={w * 0.56}
      ry="6.5"
      fill="var(--cc-ink)"
      fillOpacity="0.09"
    />
    <ellipse
      cx={x + w / 2}
      cy={bottomY + 8.5}
      rx={w * 0.36}
      ry="3"
      fill="var(--cc-ink)"
      fillOpacity="0.08"
    />
  </g>
);

const VesselGlassOutline: React.FC<{
  x: number;
  w: number;
  topY: number;
  bottomY: number;
}> = ({ x, w, topY, bottomY }) => (
  <g pointerEvents="none">
    <path
      d={`
        M ${x - 6} ${topY - 8}
        Q ${x} ${topY - 8}, ${x} ${topY}
        L ${x} ${bottomY - 14}
        Q ${x} ${bottomY}, ${x + 14} ${bottomY}
        L ${x + w - 14} ${bottomY}
        Q ${x + w} ${bottomY}, ${x + w} ${bottomY - 14}
        L ${x + w} ${topY}
        Q ${x + w} ${topY - 8}, ${x + w + 6} ${topY - 8}
      `}
      fill="none"
      stroke="var(--cc-glass-rim)"
      strokeWidth="2.25"
      strokeLinecap="round"
    />
    <line
      x1={x - 5}
      y1={topY - 8}
      x2={x + w + 5}
      y2={topY - 8}
      stroke="var(--cc-glass-rim)"
      strokeWidth="1.5"
      strokeOpacity="0.65"
    />
    <line
      x1={x - 3}
      y1={topY - 5.5}
      x2={x + w + 3}
      y2={topY - 5.5}
      stroke="var(--cc-glass-spec)"
      strokeWidth="1.15"
    />
    <path
      d={`M ${x + 12} ${bottomY + 2} L ${x + w - 12} ${bottomY + 2}`}
      stroke="var(--cc-glass-rim)"
      strokeWidth="4"
      strokeLinecap="round"
      strokeOpacity="0.5"
    />
  </g>
);

const NudgeButton: React.FC<{
  direction: 'down' | 'up';
  ingredientName: string;
  disabled: boolean;
  onNudge: (step: number) => void;
  sizeClass: string;
}> = ({ direction, ingredientName, disabled, onNudge, sizeClass }) => {
  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const holdTicksRef = useRef<number>(0);
  const didHoldRef = useRef(false);
  const onNudgeRef = useRef(onNudge);
  onNudgeRef.current = onNudge;

  const clearTimers = () => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    holdTicksRef.current = 0;
  };

  useEffect(() => clearTimers, []);
  useEffect(() => {
    if (disabled) clearTimers();
  }, [disabled]);

  const fineDelta = direction === 'up' ? 1 : -1;
  const coarseDelta = direction === 'up' ? 5 : -5;

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={
        direction === 'up'
          ? `Increase ${ingredientName} by 1%`
          : `Decrease ${ingredientName} by 1%`
      }
      title={
        direction === 'up'
          ? `Increase ${ingredientName} by 1% (hold to pour faster, Shift+click for +5%)`
          : `Decrease ${ingredientName} by 1% (hold to pour faster, Shift+click for −5%)`
      }
      onPointerDown={(e) => {
        if (disabled || e.button !== 0) return;
        didHoldRef.current = false;
        clearTimers();
        holdTimeoutRef.current = window.setTimeout(() => {
          didHoldRef.current = true;
          holdTicksRef.current = 1;
          onNudgeRef.current(fineDelta);
          holdIntervalRef.current = window.setInterval(() => {
            holdTicksRef.current += 1;
            const step = holdTicksRef.current >= 5 ? coarseDelta : fineDelta;
            onNudgeRef.current(step);
          }, 115);
        }, 300);
      }}
      onPointerUp={clearTimers}
      onPointerCancel={clearTimers}
      onPointerLeave={clearTimers}
      onClick={(e) => {
        if (disabled) return;
        if (didHoldRef.current) {
          didHoldRef.current = false;
          return;
        }
        const step = e.shiftKey ? coarseDelta : fineDelta;
        onNudgeRef.current(step);
      }}
      className={`ui-press flex shrink-0 items-center justify-center rounded-[6px] border border-[var(--cc-border)] bg-[var(--cc-surface)] text-[var(--cc-ink)] transition-[background-color,border-color,color,opacity] duration-150 hover:border-[var(--cc-copper)] hover:text-[var(--cc-copper-ink)] disabled:cursor-not-allowed disabled:opacity-35 ${sizeClass}`}
    >
      {direction === 'up' ? (
        <Plus size={12} strokeWidth={2} aria-hidden="true" />
      ) : (
        <Minus size={12} strokeWidth={2} aria-hidden="true" />
      )}
    </button>
  );
};

const PercentInput: React.FC<{
  value: number;
  maxAllowed: number;
  ingredientName: string;
  disabled: boolean;
  highlighted: boolean;
  compact?: boolean;
  onBeginEdit: () => void;
  onPreviewValue: (val: number) => void;
  onCommitEdit: (val: number) => void;
  onCancelEdit: () => void;
  onNudge: (step: number) => void;
}> = ({
  value,
  maxAllowed,
  ingredientName,
  disabled,
  highlighted,
  compact = false,
  onBeginEdit,
  onPreviewValue,
  onCommitEdit,
  onCancelEdit,
  onNudge,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<string>(String(value));
  const justFocusedRef = useRef(false);
  const escapedRef = useRef(false);

  useEffect(() => {
    if (!isEditing) {
      setDraft(String(value));
    }
  }, [value, isEditing]);

  return (
    <label
      className={`inline-flex items-center justify-center rounded-[6px] border transition-[border-color,background-color,box-shadow] duration-150 ${
        disabled
          ? 'cursor-not-allowed border-transparent bg-transparent opacity-70'
          : 'cursor-text border-[var(--cc-border)]/75 bg-[var(--cc-surface)] focus-within:border-[var(--cc-copper)] focus-within:ring-2 focus-within:ring-[var(--cc-copper)]/25 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--cc-border-strong)]'
      } ${compact ? 'h-6 px-1' : 'h-7 min-[360px]:h-8 px-1.5'}`}
      title={
        disabled
          ? `Unlock ${ingredientName} to edit percentage`
          : `Type ${ingredientName} percentage (0–${maxAllowed}%)`
      }
    >
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        aria-label={`${ingredientName} percentage`}
        aria-valuemin={0}
        aria-valuemax={maxAllowed}
        aria-valuenow={value}
        value={isEditing ? draft : String(value)}
        onFocus={(e) => {
          if (disabled) return;
          escapedRef.current = false;
          justFocusedRef.current = true;
          setIsEditing(true);
          setDraft(String(value));
          onBeginEdit();
          e.currentTarget.select();
        }}
        onMouseUp={(e) => {
          if (justFocusedRef.current) {
            e.preventDefault();
            justFocusedRef.current = false;
          }
        }}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
          if (digits === '') {
            setDraft('');
            return;
          }
          const rawNum = Number.parseInt(digits, 10);
          const clamped = clamp(rawNum, 0, maxAllowed);
          setDraft(rawNum > maxAllowed ? String(clamped) : digits);
          onPreviewValue(clamped);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            const step = (e.shiftKey ? 5 : 1) * (e.key === 'ArrowUp' ? 1 : -1);
            onNudge(step);
            const nextVal = clamp(value + step, 0, maxAllowed);
            setDraft(String(nextVal));
            onBeginEdit();
            return;
          }
          if (e.key === 'Enter') {
            e.preventDefault();
            e.currentTarget.blur();
            return;
          }
          if (e.key === 'Escape') {
            e.preventDefault();
            escapedRef.current = true;
            setIsEditing(false);
            onCancelEdit();
            e.currentTarget.blur();
          }
        }}
        onBlur={() => {
          setIsEditing(false);
          if (escapedRef.current) {
            escapedRef.current = false;
            return;
          }
          if (draft.trim() === '') {
            onCancelEdit();
            return;
          }
          const parsed = clamp(Number.parseInt(draft, 10) || 0, 0, maxAllowed);
          onCommitEdit(parsed);
        }}
        className={`font-mono-num bg-transparent text-right font-semibold outline-none focus-visible:outline-none disabled:cursor-not-allowed ${
          compact
            ? 'w-[1.85rem] text-[12px] leading-none'
            : 'w-[2.15rem] text-[16px] leading-none sm:text-[13.5px]'
        }`}
        style={{
          color: highlighted ? 'var(--cc-copper-ink)' : 'var(--cc-ink)',
        }}
      />
      <span
        aria-hidden="true"
        className={`font-mono-num select-none font-medium text-[var(--cc-muted)] ${
          compact ? 'ml-0.5 text-[10.5px]' : 'ml-0.5 text-[11.5px]'
        }`}
      >
        %
      </span>
    </label>
  );
};

export const ConcoctVessel: React.FC<ConcoctVesselProps> = ({
  ingredients,
  guess,
  actual,
  revealed,
  locked,
  theme,
  onChangeGuess,
  onToggleLock,
  onFirstInteract,
  muted,
  hoveredIndex,
  onHoverIndex,
  onActiveDividerChange,
  showDragCoach = false,
  coachNudgePulse = 0,
  actionSlot,
  afterActionSlot,
}) => {
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/:/g, ''), [rawId]);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const latestGuessRef = useRef<number[]>(guess);
  latestGuessRef.current = guess;
  const latestLockedRef = useRef<boolean[]>(locked);
  latestLockedRef.current = locked;
  const visuals = useMemo(
    () => resolvePuzzleVisuals(ingredients, theme),
    [ingredients, theme],
  );

  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(min-width: 768px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (event: MediaQueryListEvent) => {
      setIsDesktop(event.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const geo = isDesktop ? DESKTOP_GEO : MOBILE_GEO;

  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    () => {
      if (typeof window === 'undefined' || !window.matchMedia) return false;
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    },
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const [draggingDivider, setDraggingDivider] = useState<number | null>(null);
  const [hoveredDivider, setHoveredDivider] = useState<number | null>(null);

  const onActiveDividerChangeRef = useRef(onActiveDividerChange);
  onActiveDividerChangeRef.current = onActiveDividerChange;

  const activeDivider = revealed ? null : (draggingDivider ?? hoveredDivider);

  useEffect(() => {
    onActiveDividerChangeRef.current?.(activeDivider);
  }, [activeDivider]);

  useEffect(() => {
    return () => {
      onActiveDividerChangeRef.current?.(null);
    };
  }, []);

  // Damped spring oscillator state for meniscus wave
  const [wave, setWave] = useState<WaveState>({
    divider: null,
    c1: 0,
    c2: 0,
  });
  const wavePhysicsRef = useRef({
    divider: null as number | null,
    dragging: false,
    phase: 0,
    amplitude: 0,
    velocity: 0,
    rafId: 0 as number,
    lastFrameMs: 0,
  });

  const dragSessionRef = useRef<{
    divider: number;
    pointerId: number;
    startClientY: number;
    startCum: number;
    startGuess: number[];
    lastClientY: number;
    lastTimeMs: number;
    latestGuess: number[];
  } | null>(null);

  useEffect(() => {
    const physics = wavePhysicsRef.current;
    return () => {
      if (physics.rafId) {
        cancelAnimationFrame(physics.rafId);
      }
    };
  }, []);

  const ensureWaveLoop = () => {
    if (prefersReducedMotion) return;
    const physics = wavePhysicsRef.current;
    if (physics.rafId) return;

    physics.lastFrameMs = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - physics.lastFrameMs) / 1000, 0.032);
      physics.lastFrameMs = now;

      physics.phase += dt * 19;

      if (physics.dragging) {
        physics.amplitude *= Math.exp(-3.4 * dt);
        physics.velocity *= Math.exp(-5.5 * dt);
      } else {
        physics.amplitude *= Math.exp(-9.5 * dt);
        physics.velocity *= Math.exp(-10.5 * dt);
      }

      const amp = physics.amplitude;
      const tilt = physics.velocity;

      if (!physics.dragging && amp < 0.06 && Math.abs(tilt) < 0.06) {
        physics.amplitude = 0;
        physics.velocity = 0;
        physics.divider = null;
        physics.rafId = 0;
        setWave({ divider: null, c1: 0, c2: 0 });
        return;
      }

      const c1 = Math.sin(physics.phase) * amp + tilt;
      const c2 = -Math.sin(physics.phase + 0.65) * amp - tilt * 0.7;

      setWave({
        divider: physics.divider,
        c1,
        c2,
      });

      physics.rafId = requestAnimationFrame(step);
    };

    physics.rafId = requestAnimationFrame(step);
  };

  // True composition reveal animation (420ms ease-out)
  const prevRevealedRef = useRef<boolean>(revealed);
  const [revealProgress, setRevealProgress] = useState<number>(() =>
    revealed ? 1 : 0,
  );

  useEffect(() => {
    const wasRevealed = prevRevealedRef.current;
    prevRevealedRef.current = revealed;

    if (!revealed) {
      setRevealProgress(0);
      return;
    }

    if (prefersReducedMotion || wasRevealed) {
      setRevealProgress(1);
      return;
    }

    let rafId = 0;
    const duration = 420;
    const start = performance.now();
    setRevealProgress(0);

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = clamp(elapsed / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setRevealProgress(eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [revealed, prefersReducedMotion]);

  useEffect(() => {
    if (revealed) {
      setDraggingDivider(null);
      setHoveredDivider(null);
      dragSessionRef.current = null;
      wavePhysicsRef.current.dragging = false;
    }
  }, [revealed]);

  const unlockedCount = useMemo(
    () =>
      ingredients.reduce((count, _, i) => count + (locked[i] ? 0 : 1), 0),
    [ingredients, locked],
  );

  const yourVesselX =
    geo.singleVesselX + (geo.leftVesselX - geo.singleVesselX) * revealProgress;
  const yourVesselW =
    geo.singleVesselW + (geo.twinVesselW - geo.singleVesselW) * revealProgress;

  const cumulativeGuess = useMemo(() => getCumulativeValues(guess), [guess]);
  const cumulativeActual = useMemo(
    () => (actual ? getCumulativeValues(actual) : []),
    [actual],
  );

  // Stagger copper drag handles horizontally when adjacent dividers are within 12%
  const dividerLanes = useMemo(() => {
    const lanes: number[] = [];
    for (let d = 0; d < ingredients.length - 1; d += 1) {
      const yPct = cumulativeGuess[d] ?? 0;
      let lane = 0;
      if (d > 0 && Math.abs(yPct - (cumulativeGuess[d - 1] ?? -99)) < 12) {
        lane = lanes[d - 1] === 0 ? 1 : 0;
      }
      if (
        d > 1 &&
        Math.abs(yPct - (cumulativeGuess[d - 2] ?? -99)) < 12 &&
        lane === lanes[d - 2]
      ) {
        lane = 2;
      }
      lanes.push(lane);
    }
    return lanes;
  }, [ingredients.length, cumulativeGuess]);

  const clientYDeltaToPct = (deltaClientY: number): number => {
    const svg = svgRef.current;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    if (rect.height <= 0) return 0;
    const scale = Math.min(
      rect.width / geo.viewBoxW,
      rect.height / geo.viewBoxH,
    );
    const liquidPxHeight = geo.liquidHeight * scale;
    if (liquidPxHeight <= 0) return 0;
    return (deltaClientY / liquidPxHeight) * 100;
  };

  const applyDividerTarget = (
    sourceGuess: number[],
    prevGuess: number[],
    dividerIdx: number,
    targetCum: number,
  ): number[] => {
    const clampedTarget = clamp(Math.round(targetCum), 0, 100);
    const next = redistributeLayers(
      sourceGuess,
      dividerIdx,
      clampedTarget,
      locked,
    );
    if (!arraysEqual(next, prevGuess)) {
      onChangeGuess(next);
      playTickSound(muted, clampedTarget);
    }
    return next;
  };

  const handleDividerPointerDown = (
    dividerIdx: number,
    e: React.PointerEvent<Element>,
  ) => {
    if (revealed) return;
    e.preventDefault();
    e.stopPropagation();

    onFirstInteract?.();
    playCaliperGrab(true, muted);
    e.currentTarget.setPointerCapture(e.pointerId);

    const now = performance.now();
    const startCum = cumulativeGuess[dividerIdx] ?? 0;

    dragSessionRef.current = {
      divider: dividerIdx,
      pointerId: e.pointerId,
      startClientY: e.clientY,
      startCum,
      startGuess: [...guess],
      lastClientY: e.clientY,
      lastTimeMs: now,
      latestGuess: guess,
    };

    setDraggingDivider(dividerIdx);

    if (!prefersReducedMotion) {
      const physics = wavePhysicsRef.current;
      physics.divider = dividerIdx;
      physics.dragging = true;
      physics.amplitude = Math.max(physics.amplitude, 1.5);
      ensureWaveLoop();
    }
  };

  const handleDividerPointerMove = (
    dividerIdx: number,
    e: React.PointerEvent<Element>,
  ) => {
    const session = dragSessionRef.current;
    if (!session || session.divider !== dividerIdx || revealed) return;

    const now = performance.now();
    const dt = Math.max(4, now - session.lastTimeMs);
    const dy = e.clientY - session.lastClientY;
    const dragVel = dy / dt;

    session.lastClientY = e.clientY;
    session.lastTimeMs = now;

    if (!prefersReducedMotion) {
      const physics = wavePhysicsRef.current;
      physics.divider = dividerIdx;
      physics.dragging = true;
      const targetAmp = clamp(Math.abs(dragVel) * 5.2 + 0.9, 0.9, 7.2);
      physics.amplitude = Math.max(physics.amplitude, targetAmp);
      physics.velocity = clamp(dragVel * 6.5, -5.5, 5.5);
      ensureWaveLoop();
    }

    const deltaPct = clientYDeltaToPct(e.clientY - session.startClientY);
    const targetCum = session.startCum + deltaPct;
    const next = applyDividerTarget(
      session.startGuess,
      session.latestGuess,
      dividerIdx,
      targetCum,
    );
    session.latestGuess = next;
  };

  const typedIndicesRef = useRef<Set<number>>(new Set());
  const editSessionRef = useRef<{
    index: number;
    startGuess: number[];
    preserve: Set<number>;
  } | null>(null);

  const ingredientKey = useMemo(
    () => ingredients.map((ing) => ing.id).join('|'),
    [ingredients],
  );

  useEffect(() => {
    typedIndicesRef.current.clear();
    editSessionRef.current = null;
  }, [ingredientKey, revealed]);

  const getMaxAllowedForLayer = (index: number): number => {
    const locks = latestLockedRef.current;
    const vals = latestGuessRef.current;
    let otherLockedSum = 0;
    let otherUnlockedCount = 0;
    for (let i = 0; i < ingredients.length; i += 1) {
      if (i === index) continue;
      if (locks[i]) {
        otherLockedSum += vals[i] ?? 0;
      } else {
        otherUnlockedCount += 1;
      }
    }
    if (otherUnlockedCount === 0) return vals[index] ?? 0;
    return Math.max(0, 100 - otherLockedSum);
  };

  const triggerLayerWave = (index: number, delta: number) => {
    if (!prefersReducedMotion && ingredients.length > 1 && delta !== 0) {
      const adjacentDivider =
        index < ingredients.length - 1 ? index : index - 1;
      const physics = wavePhysicsRef.current;
      physics.divider = adjacentDivider;
      physics.dragging = false;
      physics.amplitude = Math.max(physics.amplitude, 2.2);
      physics.velocity = delta > 0 ? 2.0 : -2.0;
      ensureWaveLoop();
    }
  };

  const handleBeginTypedEdit = (index: number) => {
    const preserve = new Set(typedIndicesRef.current);
    preserve.delete(index);
    editSessionRef.current = {
      index,
      startGuess: [...latestGuessRef.current],
      preserve,
    };
  };

  const handlePreviewTypedValue = (index: number, targetPct: number) => {
    if (revealed || latestLockedRef.current[index]) return;
    const session =
      editSessionRef.current && editSessionRef.current.index === index
        ? editSessionRef.current
        : {
            index,
            startGuess: [...latestGuessRef.current],
            preserve: new Set(
              [...typedIndicesRef.current].filter((idx) => idx !== index),
            ),
          };
    editSessionRef.current = session;

    const prev = latestGuessRef.current;
    const next = setIngredientPercentage(
      session.startGuess,
      index,
      targetPct,
      latestLockedRef.current,
      session.preserve,
    );
    if (arraysEqual(next, prev)) return;
    const delta = (next[index] ?? 0) - (prev[index] ?? 0);
    latestGuessRef.current = next;
    onFirstInteract?.();
    onChangeGuess(next);
    playTickSound(muted, next[index] ?? 50);
    triggerLayerWave(index, delta);
  };

  const handleCommitTypedEdit = (index: number, finalPct: number) => {
    if (!revealed && !latestLockedRef.current[index]) {
      handlePreviewTypedValue(index, finalPct);
      typedIndicesRef.current.add(index);
    }
    if (editSessionRef.current?.index === index) {
      editSessionRef.current = null;
    }
  };

  const handleCancelTypedEdit = (index: number) => {
    const session = editSessionRef.current;
    if (session && session.index === index) {
      if (!arraysEqual(session.startGuess, latestGuessRef.current)) {
        latestGuessRef.current = session.startGuess;
        onChangeGuess(session.startGuess);
      }
      editSessionRef.current = null;
    }
  };

  const finishPointerDrag = (dividerIdx: number) => {
    const session = dragSessionRef.current;
    if (!session || session.divider !== dividerIdx) return;
    playCaliperGrab(false, muted);
    dragSessionRef.current = null;
    setDraggingDivider(null);
    wavePhysicsRef.current.dragging = false;
    typedIndicesRef.current.clear();
  };

  const handleNudge = (index: number, delta: number) => {
    if (revealed) return;
    const prev = latestGuessRef.current;
    const locks = latestLockedRef.current;
    const next = nudgeIngredient(prev, index, delta, locks);
    if (arraysEqual(next, prev)) return;
    latestGuessRef.current = next;
    onFirstInteract?.();
    onChangeGuess(next);
    playTickSound(muted, next[index] ?? 50);
    triggerLayerWave(index, delta);
  };

  const canNudge = (index: number, delta: number): boolean => {
    if (revealed || locked[index]) return false;
    const next = nudgeIngredient(guess, index, delta, locked);
    return !arraysEqual(next, guess);
  };

  const isDividerMovable = (dividerIdx: number): boolean => {
    if (dividerIdx < 0 || dividerIdx >= ingredients.length - 1) return false;
    let hasTopUnlocked = false;
    for (let i = 0; i <= dividerIdx; i += 1) {
      if (!locked[i]) {
        hasTopUnlocked = true;
        break;
      }
    }
    let hasBottomUnlocked = false;
    for (let i = dividerIdx + 1; i < ingredients.length; i += 1) {
      if (!locked[i]) {
        hasBottomUnlocked = true;
        break;
      }
    }
    return hasTopUnlocked && hasBottomUnlocked;
  };

  const clientYToSvgY = (clientY: number): number => {
    const svg = svgRef.current;
    if (!svg) return geo.liquidTop + geo.liquidHeight / 2;
    const rect = svg.getBoundingClientRect();
    if (rect.height <= 0) return geo.liquidTop + geo.liquidHeight / 2;
    return ((clientY - rect.top) / rect.height) * geo.viewBoxH;
  };

  const resolveLayerDivider = (
    layerIdx: number,
    clientY: number,
  ): number | null => {
    const maxDiv = ingredients.length - 2;
    if (maxDiv < 0) return null;
    if (layerIdx === 0) return isDividerMovable(0) ? 0 : null;
    if (layerIdx === ingredients.length - 1) {
      return isDividerMovable(maxDiv) ? maxDiv : null;
    }
    const topDiv = layerIdx - 1;
    const botDiv = layerIdx;
    const topOk = isDividerMovable(topDiv);
    const botOk = isDividerMovable(botDiv);
    if (topOk && !botOk) return topDiv;
    if (!topOk && botOk) return botDiv;
    if (!topOk && !botOk) return null;
    const svgY = clientYToSvgY(clientY);
    const midY =
      yourLayers[layerIdx]?.midY ?? geo.liquidTop + geo.liquidHeight / 2;
    return svgY < midY ? topDiv : botDiv;
  };

  const handleLayerPointerDown = (
    layerIdx: number,
    e: React.PointerEvent<SVGGElement>,
  ) => {
    if (revealed) return;
    const resolved = resolveLayerDivider(layerIdx, e.clientY);
    if (resolved === null) return;
    handleDividerPointerDown(resolved, e);
  };

  const handleLayerPointerMove = (
    layerIdx: number,
    e: React.PointerEvent<SVGGElement>,
  ) => {
    const session = dragSessionRef.current;
    if (session && session.pointerId === e.pointerId) {
      handleDividerPointerMove(session.divider, e);
      return;
    }
    if (!revealed && e.pointerType !== 'touch') {
      const resolved = resolveLayerDivider(layerIdx, e.clientY);
      setHoveredDivider(resolved);
    }
  };

  const handleLayerPointerUp = (e: React.PointerEvent<SVGGElement>) => {
    const session = dragSessionRef.current;
    if (session && session.pointerId === e.pointerId) {
      finishPointerDrag(session.divider);
    }
  };

  const handleCaliperKeyDown = (
    dividerIdx: number,
    e: React.KeyboardEvent<HTMLDivElement>,
  ) => {
    if (revealed) return;
    const step = e.shiftKey ? 5 : 1;
    const currentCum = cumulativeGuess[dividerIdx] ?? 0;

    let delta = 0;
    if (e.key === 'ArrowUp') {
      delta = -step;
    } else if (e.key === 'ArrowDown') {
      delta = step;
    } else {
      return;
    }

    e.preventDefault();
    onFirstInteract?.();
    applyDividerTarget(guess, guess, dividerIdx, currentCum + delta);

    if (!prefersReducedMotion) {
      const physics = wavePhysicsRef.current;
      physics.divider = dividerIdx;
      physics.dragging = false;
      physics.amplitude = 2.6;
      physics.velocity = delta < 0 ? -2.2 : 2.2;
      ensureWaveLoop();
    }
  };

  // Liquid geometry for Your Formula vessel
  const firstVisibleYourIdx = useMemo(
    () => guess.findIndex((pct) => (pct ?? 0) > 0),
    [guess],
  );

  const yourLayers: LayerGeometry[] = useMemo(() => {
    let cursorY = geo.liquidTop;
    return ingredients.map((ing, i) => {
      const pct = guess[i] ?? 0;
      const h = (pct / 100) * geo.liquidHeight;
      const yTop = cursorY;
      const yBot = cursorY + h;
      cursorY = yBot;

      const topIsWave = wave.divider === i - 1;
      const botIsWave = wave.divider === i;
      const topEdge =
        i === firstVisibleYourIdx && h >= 10 && !topIsWave ? yTop + 2.8 : yTop;

      return {
        ing,
        pct,
        yTop,
        yBot,
        midY: (yTop + yBot) / 2,
        path: buildLayerPath(
          yourVesselX,
          yourVesselW,
          topEdge,
          yBot,
          topIsWave ? wave.c1 : 0,
          topIsWave ? wave.c2 : 0,
          botIsWave ? wave.c1 : 0,
          botIsWave ? wave.c2 : 0,
        ),
      };
    });
  }, [
    ingredients,
    guess,
    firstVisibleYourIdx,
    wave,
    yourVesselX,
    yourVesselW,
    geo.liquidTop,
    geo.liquidHeight,
  ]);

  // Liquid geometry for True Composition vessel (animates bottom-up on reveal)
  const firstVisibleTrueIdx = useMemo(
    () => (actual ? actual.findIndex((pct) => (pct ?? 0) > 0) : -1),
    [actual],
  );

  const trueLayers: LayerGeometry[] = useMemo(() => {
    if (!revealed || !actual) return [];
    const totalFillHeight = geo.liquidHeight * revealProgress;
    let cursorY = geo.liquidBottom - totalFillHeight;

    return ingredients.map((ing, i) => {
      const pct = actual[i] ?? 0;
      const h = (pct / 100) * totalFillHeight;
      const yTop = cursorY;
      const yBot = cursorY + h;
      cursorY = yBot;
      const topEdge = i === firstVisibleTrueIdx && h >= 10 ? yTop + 2.8 : yTop;

      return {
        ing,
        pct,
        yTop,
        yBot,
        midY: (yTop + yBot) / 2,
        path: buildLayerPath(
          geo.rightVesselX,
          geo.twinVesselW,
          topEdge,
          yBot,
          0,
          0,
          0,
          0,
        ),
      };
    });
  }, [
    revealed,
    actual,
    firstVisibleTrueIdx,
    revealProgress,
    ingredients,
    geo.liquidHeight,
    geo.liquidBottom,
    geo.rightVesselX,
    geo.twinVesselW,
  ]);

  // Final (non-animated) True Composition vertical centers for steady callout placement
  const finalTrueMidYs = useMemo(() => {
    if (!actual) return [];
    let cursorY = geo.liquidTop;
    return ingredients.map((_, i) => {
      const pct = actual[i] ?? 0;
      const h = (pct / 100) * geo.liquidHeight;
      const mid = cursorY + h / 2;
      cursorY += h;
      return mid;
    });
  }, [actual, ingredients, geo.liquidTop, geo.liquidHeight]);

  // Auto-spaced callout vertical centers for Desktop architectural stage
  const leftCalloutYs = useMemo(
    () =>
      computeSpacedCenters(
        yourLayers.map((l) => l.midY),
        74,
        36,
        304,
      ),
    [yourLayers],
  );

  const rightCalloutYs = useMemo(
    () =>
      revealed && actual
        ? computeSpacedCenters(finalTrueMidYs, 74, 36, 304)
        : [],
    [revealed, actual, finalTrueMidYs],
  );

  const revealCalloutOpacity =
    !revealed || prefersReducedMotion
      ? revealed
        ? 1
        : 0
      : clamp((revealProgress - 0.2) / 0.65, 0, 1);

  return (
    <div className="relative mx-auto w-full max-w-[920px]">
      <MaterialPatternDefs uid={uid} visuals={visuals} />

      {/* Centered floating SVG + overlay stage (viewport-aware so jar + primary CTA always fit without scrolling) */}
      <div
        className={`relative mx-auto w-full select-none ${
          isDesktop
            ? 'aspect-[900/356] max-w-[min(900px,max(640px,calc((100dvh-250px)*2.52)))]'
            : 'aspect-[360/264] min-w-[240px] max-w-[min(350px,calc((100dvh-235px)*1.36))]'
        }`}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${geo.viewBoxW} ${geo.viewBoxH}`}
          className="block h-full w-full overflow-visible"
          role="img"
          aria-label={
            revealed
              ? 'Comparison of your guessed composition vessel and the true composition vessel'
              : 'Interactive graduated glass vessel for calibrating ingredient proportions'
          }
        >
          <defs>
            <style>{`
              @keyframes cc-bubble-rise-${uid} {
                0% {
                  transform: translateY(0px);
                  opacity: 0;
                }
                18% {
                  opacity: 0.42;
                }
                80% {
                  opacity: 0.28;
                }
                100% {
                  transform: translateY(-200px);
                  opacity: 0;
                }
              }
              .cc-vessel-bubble-${uid} {
                animation-name: cc-bubble-rise-${uid};
                animation-timing-function: linear;
                animation-iteration-count: infinite;
              }
              @keyframes cc-slosh-front-${uid} {
                0% {
                  transform: translateX(0px);
                }
                100% {
                  transform: translateX(180px);
                }
              }
              .cc-slosh-front-${uid} {
                animation: cc-slosh-front-${uid} 4.8s linear infinite;
                will-change: transform;
              }
              @media (prefers-reduced-motion: reduce) {
                .cc-vessel-bubble-${uid} {
                  display: none;
                  animation: none;
                }
                .cc-slosh-front-${uid} {
                  animation: none;
                }
              }
            `}</style>

            <clipPath id={`${uid}-clip-your`}>
              <rect
                x={yourVesselX}
                y={geo.liquidTop}
                width={yourVesselW}
                height={geo.liquidHeight}
                rx="14"
              />
              <rect
                x={yourVesselX}
                y={geo.liquidTop - 7}
                width={yourVesselW}
                height="32"
              />
            </clipPath>

            <clipPath id={`${uid}-clip-true`}>
              <rect
                x={geo.rightVesselX}
                y={geo.liquidTop}
                width={geo.twinVesselW}
                height={geo.liquidHeight}
                rx="14"
              />
              <rect
                x={geo.rightVesselX}
                y={geo.liquidTop - 7}
                width={geo.twinVesselW}
                height="32"
              />
            </clipPath>

            <linearGradient
              id={`${uid}-glass-spec`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="white" stopOpacity="0" />
              <stop offset="8%" stopColor="white" stopOpacity="0.32" />
              <stop offset="16%" stopColor="white" stopOpacity="0.06" />
              <stop offset="22%" stopColor="white" stopOpacity="0.14" />
              <stop offset="28%" stopColor="white" stopOpacity="0" />
              <stop offset="87%" stopColor="white" stopOpacity="0" />
              <stop offset="94%" stopColor="white" stopOpacity="0.18" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* DESKTOP ARCHITECTURAL LEADER LINES (Left & Right) */}
          {isDesktop && (
            <g aria-hidden="true" pointerEvents="none">
              {/* Left callout leader lines (unrevealed: 290 -> 352; revealed: 218 -> yourVesselX - 2) */}
              {yourLayers.map((layer, i) => {
                const calloutY = leftCalloutYs[i] ?? layer.midY;
                const isTouchedByDivider =
                  !revealed &&
                  activeDivider !== null &&
                  (activeDivider === i || activeDivider + 1 === i);
                const isActive = hoveredIndex === i || isTouchedByDivider;

                const xStart = revealed ? 218 : 290;
                const xEnd = revealed ? yourVesselX - 2 : 352;
                const xElbow1 = revealed ? 228 : 302;
                const xElbow2 = revealed ? Math.max(230, xEnd - 8) : 316;
                const dPath = buildElbowLeaderPath(
                  xStart,
                  calloutY,
                  xElbow1,
                  xElbow2,
                  xEnd,
                  layer.midY,
                );

                return (
                  <g key={`left-leader-${layer.ing.id}`}>
                    <path
                      d={dPath}
                      fill="none"
                      stroke={
                        isActive
                          ? 'var(--cc-copper)'
                          : 'var(--cc-border-strong)'
                      }
                      strokeWidth={isActive ? 1.75 : 1.1}
                      strokeOpacity={isActive ? 1 : 0.72}
                    />
                    <circle
                      cx={xStart}
                      cy={calloutY}
                      r={isActive ? 3 : 2.3}
                      fill={
                        isActive
                          ? 'var(--cc-copper)'
                          : (visuals[i]?.fill ?? 'var(--cc-border-strong)')
                      }
                      stroke="var(--cc-canvas)"
                      strokeWidth="1"
                    />
                    <circle
                      cx={xEnd}
                      cy={layer.midY}
                      r={isActive ? 2.8 : 2.1}
                      fill={
                        isActive
                          ? 'var(--cc-copper)'
                          : 'var(--cc-border-strong)'
                      }
                    />
                  </g>
                );
              })}

              {/* Right result callout leader lines (revealed only: 646 -> 682) */}
              {revealed &&
                actual &&
                ingredients.map((ing, i) => {
                  const layerMidY = finalTrueMidYs[i] ?? geo.liquidTop;
                  const calloutY = rightCalloutYs[i] ?? layerMidY;
                  const isActive = hoveredIndex === i;
                  const dPath = buildElbowLeaderPath(
                    646,
                    layerMidY,
                    656,
                    670,
                    682,
                    calloutY,
                  );

                  return (
                    <g
                      key={`right-leader-${ing.id}`}
                      style={{
                        opacity: revealCalloutOpacity,
                      }}
                    >
                      <path
                        d={dPath}
                        fill="none"
                        stroke={
                          isActive
                            ? 'var(--cc-copper)'
                            : 'var(--cc-border-strong)'
                        }
                        strokeWidth={isActive ? 1.75 : 1.1}
                        strokeOpacity={isActive ? 1 : 0.72}
                      />
                      <circle
                        cx={646}
                        cy={layerMidY}
                        r={isActive ? 2.8 : 2.1}
                        fill={
                          isActive
                            ? 'var(--cc-copper)'
                            : 'var(--cc-border-strong)'
                        }
                      />
                      <circle
                        cx={682}
                        cy={calloutY}
                        r={isActive ? 3 : 2.3}
                        fill={
                          isActive
                            ? 'var(--cc-copper)'
                            : (visuals[i]?.fill ?? 'var(--cc-border-strong)')
                        }
                        stroke="var(--cc-canvas)"
                        strokeWidth="1"
                      />
                    </g>
                  );
                })}
            </g>
          )}

          {/* LEFT / YOUR FORMULA VESSEL GROUP */}
          <g>
            <VesselBenchShadow
              x={yourVesselX}
              w={yourVesselW}
              bottomY={geo.liquidBottom}
            />

            {/* Graduation Scale Ticks along left rim (fades cleanly on desktop reveal) */}
            <g
              aria-hidden="true"
              style={{
                opacity: isDesktop && revealed ? 0 : 1,
                transition: prefersReducedMotion
                  ? 'none'
                  : 'opacity var(--ui-dur-fast) var(--ui-ease-out)',
              }}
            >
              {MINOR_TICKS.map((tick) => {
                const y = geo.liquidTop + (tick / 100) * geo.liquidHeight;
                return (
                  <line
                    key={`minor-${tick}`}
                    x1={yourVesselX - 8}
                    y1={y}
                    x2={yourVesselX - 3}
                    y2={y}
                    stroke="var(--cc-border-strong)"
                    strokeWidth="1"
                  />
                );
              })}

              {MAJOR_TICKS.map((tick) => {
                const y = geo.liquidTop + (tick / 100) * geo.liquidHeight;
                return (
                  <g key={`major-${tick}`}>
                    <line
                      x1={yourVesselX - 12}
                      y1={y}
                      x2={yourVesselX - 3}
                      y2={y}
                      stroke="var(--cc-ink-secondary)"
                      strokeWidth="1.25"
                    />
                    <text
                      x={yourVesselX - 13}
                      y={y + 3.2}
                      textAnchor="end"
                      className="font-mono-num"
                      fontSize="9"
                      fontWeight="500"
                      fill="var(--cc-muted)"
                      stroke="var(--cc-canvas)"
                      strokeWidth="2.8"
                      strokeLinejoin="round"
                      paintOrder="stroke"
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Glass chamber backdrop */}
            <rect
              x={yourVesselX}
              y={geo.liquidTop}
              width={yourVesselW}
              height={geo.liquidHeight}
              rx="14"
              fill="var(--cc-glass-bg)"
            />

            {/* Clipped liquid layers (entire layer body is directly draggable before reveal) */}
            <g clipPath={`url(#${uid}-clip-your)`}>
              {yourLayers.map((layer, i) => {
                const isDimmed =
                  hoveredIndex !== null && hoveredIndex !== i;
                const isFocused = hoveredIndex === i;

                return (
                  <g
                    key={layer.ing.id}
                    onMouseEnter={() => onHoverIndex(i)}
                    onMouseLeave={() => {
                      onHoverIndex(null);
                      if (draggingDivider === null) {
                        setHoveredDivider(null);
                      }
                    }}
                    onPointerDown={(e) => handleLayerPointerDown(i, e)}
                    onPointerMove={(e) => handleLayerPointerMove(i, e)}
                    onPointerUp={handleLayerPointerUp}
                    onPointerCancel={handleLayerPointerUp}
                    style={{
                      opacity: isDimmed ? 0.68 : 1,
                      cursor: revealed ? 'default' : 'ns-resize',
                      touchAction: revealed ? 'auto' : 'none',
                      transition: prefersReducedMotion
                        ? 'none'
                        : 'opacity var(--ui-dur-fast) var(--ui-ease-out)',
                    }}
                  >
                    <path
                      d={layer.path}
                      fill={`url(#${uid}-grad-${i})`}
                    />
                    <path
                      d={layer.path}
                      fill={`url(#${uid}-tex-${i})`}
                      fillOpacity={0.34}
                      pointerEvents="none"
                    />
                    {isFocused && (
                      <path
                        d={layer.path}
                        fill="white"
                        fillOpacity="0.1"
                        stroke="var(--cc-ink)"
                        strokeOpacity="0.35"
                        strokeWidth="1.5"
                        pointerEvents="none"
                      />
                    )}
                  </g>
                );
              })}

              {firstVisibleYourIdx !== -1 &&
                yourLayers[firstVisibleYourIdx] &&
                yourLayers[firstVisibleYourIdx].yBot -
                  yourLayers[firstVisibleYourIdx].yTop >=
                  10 &&
                visuals[firstVisibleYourIdx] && (
                  <LiquidSurfaceSlosh
                    uid={uid}
                    vesselX={yourVesselX}
                    surfaceY={yourLayers[firstVisibleYourIdx].yTop}
                    visual={visuals[firstVisibleYourIdx]}
                    dimmed={
                      hoveredIndex !== null &&
                      hoveredIndex !== firstVisibleYourIdx
                    }
                    prefersReducedMotion={prefersReducedMotion}
                  />
                )}

              {/* Rising micro-bubbles (omitted in reveal & reduced motion) */}
              {!revealed && !prefersReducedMotion && (
                <g aria-hidden="true" pointerEvents="none">
                  {MICRO_BUBBLE_SPECS.map((b) => (
                    <circle
                      key={b.id}
                      cx={yourVesselX + yourVesselW * b.xFrac}
                      cy={geo.liquidBottom - b.yOffset}
                      r={b.r}
                      fill="white"
                      fillOpacity="0.34"
                      stroke="white"
                      strokeOpacity="0.22"
                      strokeWidth="0.6"
                      className={`cc-vessel-bubble-${uid}`}
                      style={{
                        animationDuration: b.dur,
                        animationDelay: b.delay,
                      }}
                    />
                  ))}
                </g>
              )}

              {/* Meniscus interface hairlines + hover grip capsule */}
              {ingredients.slice(0, -1).map((_, d) => {
                const cum = cumulativeGuess[d] ?? 0;
                const y = geo.liquidTop + (cum / 100) * geo.liquidHeight;
                const isWave = wave.divider === d;
                const isActive = activeDivider === d;
                const linePath = buildDividerLinePath(
                  yourVesselX,
                  yourVesselW,
                  y,
                  isWave ? wave.c1 : 0,
                  isWave ? wave.c2 : 0,
                );
                const gripY =
                  y + (isWave ? (wave.c1 + wave.c2) * 0.28 : 0);
                const centerX = yourVesselX + yourVesselW / 2;

                return (
                  <g key={`your-div-${d}`} pointerEvents="none">
                    <path
                      d={linePath}
                      fill="none"
                      stroke={
                        isActive ? 'var(--cc-copper)' : 'rgba(20, 18, 16, 0.35)'
                      }
                      strokeWidth={isActive ? 2 : 1.15}
                    />
                    {!revealed && (
                      <g
                        style={{
                          opacity: isActive ? 1 : 0.42,
                          transition: prefersReducedMotion
                            ? 'none'
                            : 'opacity var(--ui-dur-fast) var(--ui-ease-out)',
                        }}
                      >
                        {isActive && (
                          <rect
                            x={centerX - 16}
                            y={gripY - 4}
                            width="32"
                            height="8"
                            rx="4"
                            fill="var(--cc-surface-raised)"
                            fillOpacity="0.94"
                            stroke="var(--cc-copper)"
                            strokeWidth="1.25"
                          />
                        )}
                        <line
                          x1={centerX - 7}
                          y1={gripY - 1.1}
                          x2={centerX + 7}
                          y2={gripY - 1.1}
                          stroke={isActive ? 'var(--cc-copper)' : 'white'}
                          strokeOpacity={isActive ? 1 : 0.72}
                          strokeWidth="1.15"
                          strokeLinecap="round"
                        />
                        <line
                          x1={centerX - 7}
                          y1={gripY + 1.1}
                          x2={centerX + 7}
                          y2={gripY + 1.1}
                          stroke={isActive ? 'var(--cc-copper)' : 'rgba(20,18,16,0.55)'}
                          strokeOpacity={isActive ? 1 : 0.75}
                          strokeWidth="1.15"
                          strokeLinecap="round"
                        />
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Specular highlight strip */}
              <rect
                x={yourVesselX}
                y={geo.liquidTop - 6}
                width={yourVesselW}
                height={geo.liquidHeight + 6}
                fill={`url(#${uid}-glass-spec)`}
                pointerEvents="none"
              />

              {/* Double-rimmed inner glass edge reflection */}
              <path
                d={`
                  M ${yourVesselX + 3.5} ${geo.liquidTop + 2}
                  L ${yourVesselX + 3.5} ${geo.liquidBottom - 14}
                  Q ${yourVesselX + 3.5} ${geo.liquidBottom - 3.5}, ${yourVesselX + 14} ${geo.liquidBottom - 3.5}
                `}
                fill="none"
                stroke="var(--cc-glass-spec)"
                strokeWidth="1.25"
                strokeLinecap="round"
                pointerEvents="none"
              />
            </g>

            {/* Full-width direct liquid meniscus drag strips */}
            {!revealed &&
              ingredients.slice(0, -1).map((ingAbove, d) => {
                const ingBelow = ingredients[d + 1];
                const cum = cumulativeGuess[d] ?? 0;
                const y = geo.liquidTop + (cum / 100) * geo.liquidHeight;
                return (
                  <rect
                    key={`liquid-drag-${ingAbove.id}-${ingBelow.id}`}
                    x={geo.singleVesselX}
                    y={y - 15}
                    width={geo.singleVesselW}
                    height={30}
                    fill="transparent"
                    style={{
                      cursor: 'ns-resize',
                      pointerEvents: 'auto',
                      touchAction: 'none',
                    }}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch') {
                        setHoveredDivider(d);
                        onHoverIndex(null);
                      }
                    }}
                    onPointerLeave={() => {
                      if (draggingDivider !== d) {
                        setHoveredDivider((prev) => (prev === d ? null : prev));
                      }
                    }}
                    onPointerDown={(e) => handleDividerPointerDown(d, e)}
                    onPointerMove={(e) => handleDividerPointerMove(d, e)}
                    onPointerUp={() => finishPointerDrag(d)}
                    onPointerCancel={() => finishPointerDrag(d)}
                  />
                );
              })}

            {/* Interior anti-collision labels */}
            {yourLayers.map((layer, i) => {
              const showLabel = layer.pct >= 11;
              const allowTwoLines = layer.pct >= 20;
              const maxChars = isDesktop
                ? revealed
                  ? 16
                  : 20
                : revealed
                  ? 13
                  : 18;
              const lines = wrapVesselLabel(
                layer.ing.name,
                allowTwoLines,
                maxChars,
              );
              const inkColor = visuals[i]?.ink ?? 'var(--cc-ink)';
              const topY =
                lines.length === 2 ? layer.midY - 10 : layer.midY - 3;
              const pctY =
                lines.length === 2 ? layer.midY + 15 : layer.midY + 12;
              return (
                <g
                  key={`your-lbl-${layer.ing.id}`}
                  pointerEvents="none"
                  style={{
                    opacity: showLabel ? 1 : 0,
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'opacity var(--ui-dur-fast) var(--ui-ease-out)',
                  }}
                >
                  {lines.map((line, li) => (
                    <text
                      key={li}
                      x={yourVesselX + yourVesselW / 2}
                      y={topY + li * 11.5}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="600"
                      fill={inkColor}
                    >
                      {line}
                    </text>
                  ))}
                  <text
                    x={yourVesselX + yourVesselW / 2}
                    y={pctY}
                    textAnchor="middle"
                    className="font-mono-num"
                    fontSize="12"
                    fontWeight="600"
                    fill={inkColor}
                  >
                    {layer.pct}%
                  </text>
                </g>
              );
            })}

            <VesselGlassOutline
              x={yourVesselX}
              w={yourVesselW}
              topY={geo.liquidTop}
              bottomY={geo.liquidBottom}
            />

            {/* Vessel Caption (only shown in twin-vessel reveal mode) */}
            <text
              x={yourVesselX + yourVesselW / 2}
              y={geo.liquidBottom + (isDesktop ? 22 : 20)}
              textAnchor="middle"
              fontSize={isDesktop ? '12' : '11.5'}
              fontWeight="600"
              fill="var(--cc-ink-secondary)"
              style={{
                opacity: revealed ? 1 : 0,
                transition: prefersReducedMotion
                  ? 'none'
                  : 'opacity var(--ui-dur-base) var(--ui-ease-out)',
              }}
            >
              Your Formula
            </text>

            {/* Copper Caliper Horizontal Indicator Lines (only before reveal) */}
            {!revealed &&
              ingredients.slice(0, -1).map((_, d) => {
                const cum = cumulativeGuess[d] ?? 0;
                const y = geo.liquidTop + (cum / 100) * geo.liquidHeight;
                const isActive = activeDivider === d;
                const lane = dividerLanes[d] ?? 0;
                const xEnd =
                  geo.singleVesselX +
                  geo.singleVesselW +
                  (geo.caliperBaseOffset - 12) +
                  lane * geo.caliperStep;
                return (
                  <line
                    key={`caliper-stem-${d}`}
                    x1={geo.singleVesselX + geo.singleVesselW + 2}
                    y1={y}
                    x2={xEnd}
                    y2={y}
                    stroke="var(--cc-copper)"
                    strokeWidth={isActive ? 2.25 : 1.5}
                    pointerEvents="none"
                  />
                );
              })}
          </g>

          {/* DASHED COMPARISON BRIDGES (between Your & True in revealed mode) */}
          {revealed && actual && (
            <g
              aria-hidden="true"
              style={{
                opacity: revealProgress > 0.35 ? 1 : 0,
                transition: prefersReducedMotion
                  ? 'none'
                  : 'opacity var(--ui-dur-base) var(--ui-ease-out)',
              }}
            >
              {ingredients.slice(0, -1).map((_, d) => {
                const yLeft =
                  geo.liquidTop +
                  ((cumulativeGuess[d] ?? 0) / 100) * geo.liquidHeight;
                const yRight =
                  geo.liquidTop +
                  ((cumulativeActual[d] ?? 0) / 100) * geo.liquidHeight;
                const isHighlighted =
                  hoveredIndex === d || hoveredIndex === d + 1;
                return (
                  <line
                    key={`bridge-${d}`}
                    x1={yourVesselX + yourVesselW + 4}
                    y1={yLeft}
                    x2={geo.rightVesselX - 4}
                    y2={yRight}
                    stroke={
                      isHighlighted
                        ? 'var(--cc-copper)'
                        : 'var(--cc-border-strong)'
                    }
                    strokeWidth={isHighlighted ? 1.75 : 1.25}
                    strokeDasharray="3 3"
                  />
                );
              })}
            </g>
          )}

          {/* RIGHT / TRUE COMPOSITION VESSEL (appears on reveal) */}
          {revealed && actual && (
            <g
              style={{
                opacity: revealed ? 1 : 0,
                transition: prefersReducedMotion
                  ? 'none'
                  : 'opacity var(--ui-dur-base) var(--ui-ease-out)',
              }}
            >
              <VesselBenchShadow
                x={geo.rightVesselX}
                w={geo.twinVesselW}
                bottomY={geo.liquidBottom}
              />

              <rect
                x={geo.rightVesselX}
                y={geo.liquidTop}
                width={geo.twinVesselW}
                height={geo.liquidHeight}
                rx="14"
                fill="var(--cc-glass-bg)"
              />

              <g clipPath={`url(#${uid}-clip-true)`}>
                {trueLayers.map((layer, i) => {
                  const isDimmed =
                    hoveredIndex !== null && hoveredIndex !== i;
                  const isFocused = hoveredIndex === i;

                  return (
                    <g
                      key={`true-${layer.ing.id}`}
                      onMouseEnter={() => onHoverIndex(i)}
                      onMouseLeave={() => onHoverIndex(null)}
                      style={{
                        opacity: isDimmed ? 0.68 : 1,
                        transition: prefersReducedMotion
                          ? 'none'
                          : 'opacity var(--ui-dur-fast) var(--ui-ease-out)',
                      }}
                    >
                      <path
                        d={layer.path}
                        fill={`url(#${uid}-grad-${i})`}
                      />
                      <path
                        d={layer.path}
                        fill={`url(#${uid}-tex-${i})`}
                        fillOpacity={0.34}
                        pointerEvents="none"
                      />
                      {isFocused && (
                        <path
                          d={layer.path}
                          fill="white"
                          fillOpacity="0.1"
                          stroke="var(--cc-ink)"
                          strokeOpacity="0.35"
                          strokeWidth="1.5"
                          pointerEvents="none"
                        />
                      )}
                    </g>
                  );
                })}

                {firstVisibleTrueIdx !== -1 &&
                  trueLayers[firstVisibleTrueIdx] &&
                  trueLayers[firstVisibleTrueIdx].yBot -
                    trueLayers[firstVisibleTrueIdx].yTop >=
                    10 &&
                  visuals[firstVisibleTrueIdx] && (
                    <LiquidSurfaceSlosh
                      uid={uid}
                      vesselX={geo.rightVesselX}
                      surfaceY={trueLayers[firstVisibleTrueIdx].yTop}
                      visual={visuals[firstVisibleTrueIdx]}
                      dimmed={
                        hoveredIndex !== null &&
                        hoveredIndex !== firstVisibleTrueIdx
                      }
                      prefersReducedMotion={prefersReducedMotion}
                    />
                  )}

                {/* Interface hairlines */}
                {trueLayers.slice(0, -1).map((layer, d) => (
                  <line
                    key={`true-div-${d}`}
                    x1={geo.rightVesselX}
                    y1={layer.yBot}
                    x2={geo.rightVesselX + geo.twinVesselW}
                    y2={layer.yBot}
                    stroke="rgba(20, 18, 16, 0.32)"
                    strokeWidth="1.15"
                    pointerEvents="none"
                  />
                ))}

                <rect
                  x={geo.rightVesselX}
                  y={geo.liquidTop - 6}
                  width={geo.twinVesselW}
                  height={geo.liquidHeight + 6}
                  fill={`url(#${uid}-glass-spec)`}
                  pointerEvents="none"
                />

                <path
                  d={`
                    M ${geo.rightVesselX + 3.5} ${geo.liquidTop + 2}
                    L ${geo.rightVesselX + 3.5} ${geo.liquidBottom - 14}
                    Q ${geo.rightVesselX + 3.5} ${geo.liquidBottom - 3.5}, ${geo.rightVesselX + 14} ${geo.liquidBottom - 3.5}
                  `}
                  fill="none"
                  stroke="var(--cc-glass-spec)"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  pointerEvents="none"
                />
              </g>

              {/* Anti-collision interior labels */}
              {trueLayers.map((layer, i) => {
                const showLabel = layer.pct >= 11 && revealProgress > 0.72;
                const allowTwoLines = layer.pct >= 20;
                const lines = wrapVesselLabel(
                  layer.ing.name,
                  allowTwoLines,
                  isDesktop ? 16 : 13,
                );
                const inkColor = visuals[i]?.ink ?? 'var(--cc-ink)';
                const topY =
                  lines.length === 2 ? layer.midY - 10 : layer.midY - 3;
                const pctY =
                  lines.length === 2 ? layer.midY + 15 : layer.midY + 12;
                return (
                  <g
                    key={`true-lbl-${layer.ing.id}`}
                    pointerEvents="none"
                    style={{
                      opacity: showLabel ? 1 : 0,
                      transition: prefersReducedMotion
                        ? 'none'
                        : 'opacity var(--ui-dur-fast) var(--ui-ease-out)',
                    }}
                  >
                    {lines.map((line, li) => (
                      <text
                        key={li}
                        x={geo.rightVesselX + geo.twinVesselW / 2}
                        y={topY + li * 11.5}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="600"
                        fill={inkColor}
                      >
                        {line}
                      </text>
                    ))}
                    <text
                      x={geo.rightVesselX + geo.twinVesselW / 2}
                      y={pctY}
                      textAnchor="middle"
                      className="font-mono-num"
                      fontSize="12"
                      fontWeight="600"
                      fill={inkColor}
                    >
                      {layer.pct}%
                    </text>
                  </g>
                );
              })}

              <VesselGlassOutline
                x={geo.rightVesselX}
                w={geo.twinVesselW}
                topY={geo.liquidTop}
                bottomY={geo.liquidBottom}
              />

              <text
                x={geo.rightVesselX + geo.twinVesselW / 2}
                y={geo.liquidBottom + (isDesktop ? 22 : 20)}
                textAnchor="middle"
                fontSize={isDesktop ? '12' : '11.5'}
                fontWeight="600"
                fill="var(--cc-primary)"
              >
                True Composition
              </text>
            </g>
          )}
        </svg>

        {/* DESKTOP LEFT ARCHITECTURAL CALLOUT CARDS (Unrevealed & Revealed) */}
        {isDesktop && (
          <div
            role="list"
            aria-label="Formula ingredients"
            className="pointer-events-none absolute inset-0"
          >
            {ingredients.map((ing, i) => {
              const currentPct = guess[i] ?? 0;
              const isLocked = Boolean(locked[i]);
              const canToggleLock = isLocked || unlockedCount > 2;
              const isTouchedByDivider =
                !revealed &&
                activeDivider !== null &&
                (activeDivider === i || activeDivider + 1 === i);
              const isHovered = hoveredIndex === i;

              const calloutY = leftCalloutYs[i] ?? yourLayers[i]?.midY ?? 150;
              const topPct = (calloutY / geo.viewBoxH) * 100;
              const leftPct = 0;
              const widthPct = ((revealed ? 218 : 290) / geo.viewBoxW) * 100;
              const canDec = canNudge(i, -1);
              const canInc = canNudge(i, 1);

              return (
                <div
                  key={`left-callout-${ing.id}`}
                  role="listitem"
                  onMouseEnter={() => onHoverIndex(i)}
                  onMouseLeave={() => onHoverIndex(null)}
                  onFocus={() => onHoverIndex(i)}
                  onBlur={(e) => {
                    if (
                      !e.currentTarget.contains(e.relatedTarget as Node | null)
                    ) {
                      onHoverIndex(null);
                    }
                  }}
                  style={{
                    top: `${topPct}%`,
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                    transform: 'translateY(-50%)',
                    borderColor:
                      isHovered || isTouchedByDivider
                        ? 'var(--cc-copper)'
                        : 'var(--cc-border)',
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'top var(--ui-dur-fast) var(--ui-ease-out), border-color var(--ui-dur-fast) var(--ui-ease-out), background-color var(--ui-dur-fast) var(--ui-ease-out), box-shadow var(--ui-dur-fast) var(--ui-ease-out)',
                  }}
                  className={`pointer-events-auto absolute flex flex-col gap-1.5 rounded-[13px] border bg-[var(--cc-surface)]/88 px-3 py-2 backdrop-blur-md ${
                    isHovered || isTouchedByDivider
                      ? 'shadow-[var(--cc-shadow-card)]'
                      : 'shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <PigmentDot
                        visual={visuals[i]}
                        index={i}
                        uid={uid}
                        size={16}
                      />
                      <span
                        title={ing.name}
                        className="truncate text-[12.5px] font-semibold leading-tight"
                        style={{ color: 'var(--cc-ink)' }}
                      >
                        {ing.name}
                      </span>
                    </div>

                    {!revealed && (
                      <button
                        type="button"
                        onClick={() => onToggleLock(i)}
                        disabled={!canToggleLock}
                        aria-pressed={isLocked}
                        aria-label={
                          !canToggleLock
                            ? `Cannot lock ${ing.name}; at least two layers must remain unlocked`
                            : isLocked
                              ? `Unlock ${ing.name}`
                              : `Lock ${ing.name}`
                        }
                        title={
                          !canToggleLock
                            ? 'At least two layers must remain unlocked to balance 100%'
                            : isLocked
                              ? `Unlock ${ing.name}`
                              : `Lock ${ing.name} proportion`
                        }
                        className="ui-press flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border transition-[background-color,border-color,color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-40"
                        style={{
                          backgroundColor: isLocked
                            ? 'var(--cc-copper-soft)'
                            : 'transparent',
                          borderColor: isLocked
                            ? 'var(--cc-copper)'
                            : 'var(--cc-border)',
                          color: isLocked
                            ? 'var(--cc-copper-ink)'
                            : 'var(--cc-muted)',
                        }}
                      >
                        {isLocked ? (
                          <Lock
                            size={12}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        ) : (
                          <Unlock
                            size={12}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    )}
                  </div>

                  {!revealed ? (
                    <div className="flex items-center justify-between gap-2.5">
                      <p
                        title={ing.descriptor}
                        className="line-clamp-2 min-w-0 flex-1 text-[10.5px] leading-[1.25]"
                        style={{ color: 'var(--cc-ink-secondary)' }}
                      >
                        {ing.descriptor}
                      </p>

                      <div className="flex shrink-0 items-center gap-0.5 rounded-[8px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/85 p-0.5">
                        <NudgeButton
                          direction="down"
                          ingredientName={ing.name}
                          disabled={!canDec}
                          onNudge={(step) => handleNudge(i, step)}
                          sizeClass="h-6 w-6"
                        />
                        <PercentInput
                          value={currentPct}
                          maxAllowed={getMaxAllowedForLayer(i)}
                          ingredientName={ing.name}
                          disabled={isLocked}
                          highlighted={isTouchedByDivider}
                          compact
                          onBeginEdit={() => handleBeginTypedEdit(i)}
                          onPreviewValue={(val) =>
                            handlePreviewTypedValue(i, val)
                          }
                          onCommitEdit={(val) => handleCommitTypedEdit(i, val)}
                          onCancelEdit={() => handleCancelTypedEdit(i)}
                          onNudge={(step) => handleNudge(i, step)}
                        />
                        <NudgeButton
                          direction="up"
                          ingredientName={ing.name}
                          disabled={!canInc}
                          onNudge={(step) => handleNudge(i, step)}
                          sizeClass="h-6 w-6"
                        />
                      </div>
                    </div>
                  ) : (
                    <p
                      title={ing.descriptor}
                      className="line-clamp-2 text-[10.5px] leading-[1.28]"
                      style={{ color: 'var(--cc-ink-secondary)' }}
                    >
                      {ing.descriptor}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* DESKTOP RIGHT RESULT CALLOUTS (Revealed only) */}
        {isDesktop && revealed && actual && (
          <div
            aria-label="Layer accuracy results"
            className="pointer-events-none absolute inset-0"
          >
            {ingredients.map((ing, i) => {
              const currentPct = guess[i] ?? 0;
              const actualPct = actual[i];
              const deltaInfo =
                actualPct !== undefined
                  ? getDeltaStyle(currentPct - actualPct)
                  : null;
              const isHovered = hoveredIndex === i;

              const calloutY = rightCalloutYs[i] ?? finalTrueMidYs[i] ?? 150;
              const topPct = (calloutY / geo.viewBoxH) * 100;
              const leftPct = (682 / geo.viewBoxW) * 100;
              const widthPct = (218 / geo.viewBoxW) * 100;

              return (
                <div
                  key={`right-callout-${ing.id}`}
                  onMouseEnter={() => onHoverIndex(i)}
                  onMouseLeave={() => onHoverIndex(null)}
                  style={{
                    top: `${topPct}%`,
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                    transform: 'translateY(-50%)',
                    opacity: revealCalloutOpacity,
                    borderColor: isHovered
                      ? 'var(--cc-copper)'
                      : 'var(--cc-border)',
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'border-color var(--ui-dur-fast) var(--ui-ease-out), box-shadow var(--ui-dur-fast) var(--ui-ease-out)',
                  }}
                  className={`pointer-events-auto absolute overflow-hidden rounded-[13px] border bg-[var(--cc-surface)]/88 px-3 py-2 backdrop-blur-md ${
                    isHovered ? 'shadow-[var(--cc-shadow-card)]' : 'shadow-xs'
                  }`}
                >
                  {deltaInfo && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-1 w-[3px] rounded-full"
                      style={{ backgroundColor: deltaInfo.fg }}
                    />
                  )}
                  <div className="flex flex-col gap-1 pl-1.5">
                    <div className="flex items-center gap-1.5">
                      <PigmentDot
                        visual={visuals[i]}
                        index={i}
                        uid={uid}
                        size={12}
                      />
                      <span
                        title={ing.name}
                        className="truncate text-[11px] font-semibold leading-tight"
                        style={{ color: 'var(--cc-ink)' }}
                      >
                        {ing.name}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11.5px] leading-tight">
                      <div className="flex items-center gap-1">
                        <span
                          className="font-mono-num font-medium"
                          style={{ color: 'var(--cc-ink-secondary)' }}
                        >
                          {currentPct}%
                        </span>
                        <ArrowRight
                          size={11}
                          strokeWidth={1.75}
                          aria-hidden="true"
                          style={{ color: 'var(--cc-ink-secondary)' }}
                        />
                        <span
                          className="font-mono-num font-semibold"
                          style={{ color: 'var(--cc-ink)' }}
                        >
                          {actualPct ?? '—'}%
                        </span>
                      </div>

                      {deltaInfo && (
                        <span
                          title={deltaInfo.title}
                          className="ui-badge-pop font-mono-num inline-flex items-center gap-0.5 rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: deltaInfo.bg,
                            color: deltaInfo.fg,
                          }}
                        >
                          {deltaInfo.isExact && (
                            <Check
                              size={11}
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                          )}
                          {deltaInfo.label}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Accessible HTML Overlay Copper Drag Handles (>= 44x44px hit targets) */}
        {!revealed &&
          ingredients.slice(0, -1).map((ingAbove, d) => {
            const ingBelow = ingredients[d + 1];
            const cumPct = cumulativeGuess[d] ?? 0;
            const ySvg = geo.liquidTop + (cumPct / 100) * geo.liquidHeight;
            const topPct = (ySvg / geo.viewBoxH) * 100;
            const lane = dividerLanes[d] ?? 0;
            const leftPct =
              ((geo.singleVesselX +
                geo.singleVesselW +
                geo.caliperBaseOffset +
                lane * geo.caliperStep) /
                geo.viewBoxW) *
              100;
            const isDragging = draggingDivider === d;
            const isCaliperActive = activeDivider === d;
            const bothLocked = Boolean(locked[d] && locked[d + 1]);
            const isCoachTarget = showDragCoach && d === 0 && !bothLocked;
            const shouldBeckon =
              isCoachTarget && !prefersReducedMotion && !isCaliperActive;

            return (
              <React.Fragment key={`handle-${ingAbove.id}-${ingBelow.id}`}>
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label={`Drag up or down to adjust ${ingAbove.name} and ${ingBelow.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={cumPct}
                  aria-valuetext={`${ingAbove.name} ${guess[d]}%, ${ingBelow.name} ${guess[d + 1]}%`}
                  aria-orientation="vertical"
                  onPointerDown={(e) => handleDividerPointerDown(d, e)}
                  onPointerMove={(e) => handleDividerPointerMove(d, e)}
                  onPointerUp={() => finishPointerDrag(d)}
                  onPointerCancel={() => finishPointerDrag(d)}
                  onKeyDown={(e) => handleCaliperKeyDown(d, e)}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch') {
                      setHoveredDivider(d);
                    }
                  }}
                  onPointerLeave={() => {
                    if (draggingDivider !== d) {
                      setHoveredDivider((prev) => (prev === d ? null : prev));
                    }
                  }}
                  onFocus={() => setHoveredDivider(d)}
                  onBlur={() =>
                    setHoveredDivider((prev) => (prev === d ? null : prev))
                  }
                  style={{
                    top: `${topPct}%`,
                    left: `${leftPct}%`,
                    transform: 'translate(-50%, -50%)',
                    touchAction: 'none',
                  }}
                  className={`group absolute flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cc-copper)] ${
                    isDragging
                      ? 'z-30 cursor-grabbing'
                      : 'z-20 cursor-grab'
                  }`}
                >
                  <span
                    key={
                      isCoachTarget && coachNudgePulse > 0
                        ? `nudge-${coachNudgePulse}`
                        : 'thumb'
                    }
                    aria-hidden="true"
                    className={`flex h-[32px] w-[28px] items-center justify-center rounded-[9px] border shadow-sm transition-[transform,background-color,border-color,box-shadow] duration-150 ${
                      prefersReducedMotion
                        ? ''
                        : isCoachTarget && coachNudgePulse > 0
                          ? 'cc-coach-nudge'
                          : shouldBeckon
                            ? 'cc-handle-beckon'
                            : isCaliperActive
                              ? 'scale-105'
                              : '[@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105'
                    }`}
                    style={{
                      backgroundColor: bothLocked
                        ? 'var(--cc-surface-subtle)'
                        : isDragging || isCaliperActive || isCoachTarget
                          ? 'var(--cc-copper)'
                          : 'var(--cc-copper)',
                      borderColor: bothLocked
                        ? 'var(--cc-border-strong)'
                        : 'var(--cc-surface)',
                      color: bothLocked
                        ? 'var(--cc-muted)'
                        : 'var(--cc-primary-ink)',
                      boxShadow: bothLocked
                        ? 'none'
                        : isCaliperActive || isCoachTarget
                          ? '0 0 0 2px var(--cc-copper), 0 4px 10px -4px rgba(24, 16, 10, 0.35)'
                          : '0 2px 6px -2px rgba(24, 16, 10, 0.28)',
                      opacity: bothLocked ? 0.85 : isDragging ? 1 : 0.96,
                    }}
                  >
                    {bothLocked ? (
                      <Lock size={12} strokeWidth={2} />
                    ) : (
                      <ChevronsUpDown size={15} strokeWidth={2.2} />
                    )}
                  </span>
                </div>

                {/* First-time anchored "Drag" callout beside/above the top handle */}
                {isCoachTarget && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute z-30 flex items-center gap-1 whitespace-nowrap rounded-full border border-[var(--cc-copper)] bg-[var(--cc-surface-raised)] font-semibold text-[var(--cc-copper-ink)] shadow-sm ${
                      isDesktop
                        ? 'px-2.5 py-1 text-[11.5px]'
                        : 'px-2 py-0.5 text-[11px]'
                    }`}
                    style={
                      isDesktop
                        ? {
                            top: `${topPct}%`,
                            left: `calc(${leftPct}% + 22px)`,
                            transform: 'translateY(-50%)',
                          }
                        : {
                            top: `calc(${topPct}% - 22px)`,
                            right: '2px',
                            transform: 'translateY(-100%)',
                          }
                    }
                  >
                    <ChevronsUpDown
                      size={12}
                      strokeWidth={2}
                      className="shrink-0 text-[var(--cc-copper)]"
                    />
                    <span>{isDesktop ? 'Drag up or down' : 'Drag'}</span>
                  </div>
                )}
              </React.Fragment>
            );
          })}

        {/* Floating Caliper Readout Badge while dragging */}
        {!revealed && draggingDivider !== null && (
          <div
            aria-live="polite"
            className={`pointer-events-none absolute z-40 max-w-[152px] rounded-[10px] border px-2.5 py-1.5 shadow-sm backdrop-blur-sm ${
              isDesktop ? 'right-1' : 'left-1'
            }`}
            style={{
              top: `clamp(8px, calc(${
                ((geo.liquidTop +
                  ((cumulativeGuess[draggingDivider] ?? 0) / 100) *
                    geo.liquidHeight) /
                  geo.viewBoxH) *
                100
              }% - 52px), calc(100% - 58px))`,
              backgroundColor: 'var(--cc-surface-raised)',
              borderColor: 'var(--cc-copper)',
            }}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] leading-tight">
              <span
                className="truncate font-medium"
                style={{ color: 'var(--cc-ink-secondary)' }}
              >
                {ingredients[draggingDivider]?.name}
              </span>
              <span
                className="font-mono-num shrink-0 font-semibold"
                style={{ color: 'var(--cc-ink)' }}
              >
                {guess[draggingDivider]}%
              </span>
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] leading-tight">
              <span
                className="truncate font-medium"
                style={{ color: 'var(--cc-ink-secondary)' }}
              >
                {ingredients[draggingDivider + 1]?.name}
              </span>
              <span
                className="font-mono-num shrink-0 font-semibold"
                style={{ color: 'var(--cc-ink)' }}
              >
                {guess[draggingDivider + 1]}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Persistent Primary Action Dock directly beneath the jar (Pour & Reveal AND Next Specimen / Lab Report) */}
      {actionSlot && (
        <div
          className={`relative z-20 flex w-full flex-col items-center gap-1.5 ${
            revealed ? 'mt-1.5 sm:mt-2' : '-mt-3 sm:-mt-3.5'
          }`}
        >
          {actionSlot}
        </div>
      )}

      {/* Post-action editorial content (e.g. RevealCard Lab Note) placed cleanly before mobile breakdown */}
      {afterActionSlot && (
        <div className="mt-2.5 flex w-full flex-col items-center">
          {afterActionSlot}
        </div>
      )}

      {/* MOBILE COMPACT TRANSLUCENT INGREDIENT CONTROLS (< 768px) */}
      {!isDesktop && (
        <div
          role="list"
          aria-label="Formula ingredients"
          className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2"
        >
          {ingredients.map((ing, i) => {
            const currentPct = guess[i] ?? 0;
            const actualPct = actual?.[i];
            const isLocked = Boolean(locked[i]);
            const canToggleLock = isLocked || unlockedCount > 2;
            const canDec = canNudge(i, -1);
            const canInc = canNudge(i, 1);
            const isHovered = hoveredIndex === i;
            const isTouchedByDivider =
              !revealed &&
              activeDivider !== null &&
              (activeDivider === i || activeDivider + 1 === i);

            const deltaInfo =
              revealed && actualPct !== undefined
                ? getDeltaStyle(currentPct - actualPct)
                : null;

            return (
              <div
                key={`mobile-chip-${ing.id}`}
                role="listitem"
                onMouseEnter={() => onHoverIndex(i)}
                onMouseLeave={() => onHoverIndex(null)}
                onFocus={() => onHoverIndex(i)}
                onBlur={(e) => {
                  if (
                    !e.currentTarget.contains(e.relatedTarget as Node | null)
                  ) {
                    onHoverIndex(null);
                  }
                }}
                style={{
                  borderColor:
                    isHovered || isTouchedByDivider
                      ? 'var(--cc-copper)'
                      : 'var(--cc-border)',
                }}
                className="flex flex-col gap-1 rounded-[12px] border bg-[var(--cc-surface)]/88 px-2.5 py-1.5 backdrop-blur-md transition-[border-color,background-color] duration-150"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <PigmentDot
                      visual={visuals[i]}
                      index={i}
                      uid={uid}
                      size={15}
                    />
                    <span
                      className="truncate text-[13px] font-semibold leading-snug"
                      style={{ color: 'var(--cc-ink)' }}
                    >
                      {ing.name}
                    </span>
                  </div>

                  {!revealed ? (
                    <button
                      type="button"
                      onClick={() => onToggleLock(i)}
                      disabled={!canToggleLock}
                      aria-pressed={isLocked}
                      aria-label={
                        !canToggleLock
                          ? `Cannot lock ${ing.name}; at least two layers must remain unlocked`
                          : isLocked
                            ? `Unlock ${ing.name}`
                            : `Lock ${ing.name}`
                      }
                      title={
                        !canToggleLock
                          ? 'At least two layers must remain unlocked to balance 100%'
                          : isLocked
                            ? `Unlock ${ing.name}`
                            : `Lock ${ing.name} proportion`
                      }
                      className="ui-press hit-target-44 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border transition-[background-color,border-color,color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-40"
                      style={{
                        backgroundColor: isLocked
                          ? 'var(--cc-copper-soft)'
                          : 'transparent',
                        borderColor: isLocked
                          ? 'var(--cc-copper)'
                          : 'var(--cc-border)',
                        color: isLocked
                          ? 'var(--cc-copper-ink)'
                          : 'var(--cc-muted)',
                      }}
                    >
                      {isLocked ? (
                        <Lock
                          size={13}
                          strokeWidth={1.85}
                          aria-hidden="true"
                        />
                      ) : (
                        <Unlock
                          size={13}
                          strokeWidth={1.85}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  ) : (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <div className="flex items-center gap-1 text-[11.5px]">
                        <span
                          className="font-mono-num font-medium"
                          style={{ color: 'var(--cc-ink-secondary)' }}
                        >
                          {currentPct}%
                        </span>
                        <ArrowRight
                          size={11}
                          strokeWidth={1.75}
                          aria-hidden="true"
                          style={{ color: 'var(--cc-muted)' }}
                        />
                        <span
                          className="font-mono-num font-semibold"
                          style={{ color: 'var(--cc-ink)' }}
                        >
                          {actualPct ?? '—'}%
                        </span>
                      </div>

                      {deltaInfo && (
                        <span
                          title={deltaInfo.title}
                          className="ui-badge-pop font-mono-num inline-flex items-center gap-0.5 rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: deltaInfo.bg,
                            color: deltaInfo.fg,
                          }}
                        >
                          {deltaInfo.isExact && (
                            <Check
                              size={11}
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                          )}
                          {deltaInfo.label}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {!revealed ? (
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className="min-w-0 flex-1 truncate text-[11px] leading-snug"
                      style={{ color: 'var(--cc-ink-secondary)' }}
                    >
                      {ing.descriptor}
                    </p>

                    <div className="flex shrink-0 items-center gap-0.5 rounded-[9px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/85 p-0.5">
                      <NudgeButton
                        direction="down"
                        ingredientName={ing.name}
                        disabled={!canDec}
                        onNudge={(step) => handleNudge(i, step)}
                        sizeClass="h-7 w-7 min-[360px]:h-8 min-[360px]:w-8"
                      />
                      <PercentInput
                        value={currentPct}
                        maxAllowed={getMaxAllowedForLayer(i)}
                        ingredientName={ing.name}
                        disabled={isLocked}
                        highlighted={isTouchedByDivider}
                        onBeginEdit={() => handleBeginTypedEdit(i)}
                        onPreviewValue={(val) =>
                          handlePreviewTypedValue(i, val)
                        }
                        onCommitEdit={(val) => handleCommitTypedEdit(i, val)}
                        onCancelEdit={() => handleCancelTypedEdit(i)}
                        onNudge={(step) => handleNudge(i, step)}
                      />
                      <NudgeButton
                        direction="up"
                        ingredientName={ing.name}
                        disabled={!canInc}
                        onNudge={(step) => handleNudge(i, step)}
                        sizeClass="h-7 w-7 min-[360px]:h-8 min-[360px]:w-8"
                      />
                    </div>
                  </div>
                ) : (
                  <p
                    className="text-[11px] leading-snug"
                    style={{ color: 'var(--cc-ink-secondary)' }}
                  >
                    {ing.descriptor}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
