import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Lock, Unlock } from 'lucide-react';
import type { Ingredient, ThemeMode } from '../types/game';
import {
  resolvePuzzleVisuals,
  type MaterialTextureId,
  type ResolvedIngredientVisual,
} from '../lib/materialVisuals';
import { redistributeLayers } from '../lib/scoring';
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
  viewBoxW: 680,
  viewBoxH: 376,
  singleVesselW: 192,
  twinVesselW: 148,
  liquidTop: 30,
  liquidBottom: 330,
  liquidHeight: 300,
  singleVesselX: 244, // 244..436 dead-center
  leftVesselX: 166, // 166..314
  rightVesselX: 366, // 366..514
  caliperBaseOffset: 28, // 464, 494, 524 (inside 436..540)
  caliperStep: 30,
};

const MOBILE_GEO: StageGeometry = {
  viewBoxW: 360,
  viewBoxH: 340,
  singleVesselW: 168,
  twinVesselW: 124,
  liquidTop: 24,
  liquidBottom: 304,
  liquidHeight: 280,
  singleVesselX: 92, // 92..260
  leftVesselX: 44, // 44..168
  rightVesselX: 192, // 192..316
  caliperBaseOffset: 22, // 282, 308, 334 (inside 260..360)
  caliperStep: 26,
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
      strokeOpacity="0.2"
    />
  </svg>
);

function getDeltaStyle(diff: number): {
  label: string;
  fg: string;
  bg: string;
  isExact: boolean;
} {
  if (diff === 0) {
    return {
      label: 'Spot on',
      fg: 'var(--cc-success)',
      bg: 'var(--cc-success-bg)',
      isExact: true,
    };
  }

  const abs = Math.abs(diff);
  const label = diff > 0 ? `+${abs}%` : `−${abs}%`;

  if (abs <= 5) {
    return {
      label,
      fg: 'var(--cc-success)',
      bg: 'var(--cc-success-bg)',
      isExact: false,
    };
  }
  if (abs <= 12) {
    return {
      label,
      fg: 'var(--cc-warn)',
      bg: 'var(--cc-warn-bg)',
      isExact: false,
    };
  }
  return {
    label,
    fg: 'var(--cc-danger)',
    bg: 'var(--cc-danger-bg)',
    isExact: false,
  };
}

// MaterialPatternDefs & PigmentDot defined above

const LiquidSurfaceSlosh: React.FC<{
  uid: string;
  layer: 'back' | 'front';
  vesselX: number;
  surfaceY: number;
  visual: ResolvedIngredientVisual;
  dimmed: boolean;
  prefersReducedMotion: boolean;
}> = ({ uid, layer, vesselX, surfaceY, visual, dimmed, prefersReducedMotion }) => {
  const isBack = layer === 'back';
  const wave = isBack
    ? buildSurfaceWavePaths(vesselX, 144, 3, surfaceY - 0.5, 4.4, surfaceY + 4.2)
    : buildSurfaceWavePaths(vesselX - 180, 180, 3, surfaceY + 0.1, 5.0, surfaceY + 3.8);
  const animClass = prefersReducedMotion
    ? undefined
    : isBack
      ? `cc-slosh-back-${uid}`
      : `cc-slosh-front-${uid}`;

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
        {isBack ? (
          <>
            <path d={wave.fill} fill={visual.fill} fillOpacity={0.42} />
            <path
              d={wave.curve}
              fill="none"
              stroke={visual.fillBottom}
              strokeOpacity={0.28}
              strokeWidth="0.9"
            />
          </>
        ) : (
          <>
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
          </>
        )}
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
}) => {
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/:/g, ''), [rawId]);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const visuals = useMemo(
    () => resolvePuzzleVisuals(ingredients, theme),
    [ingredients, theme],
  );

  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(min-width: 640px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 640px)');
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

  // Stagger copper caliper handles horizontally when adjacent dividers are within 8%
  const dividerLanes = useMemo(() => {
    const lanes: number[] = [];
    for (let d = 0; d < ingredients.length - 1; d += 1) {
      const yPct = cumulativeGuess[d] ?? 0;
      let lane = 0;
      if (d > 0 && Math.abs(yPct - (cumulativeGuess[d - 1] ?? -99)) < 8) {
        lane = lanes[d - 1] === 0 ? 1 : 0;
      }
      if (
        d > 1 &&
        Math.abs(yPct - (cumulativeGuess[d - 2] ?? -99)) < 8 &&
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

  const finishPointerDrag = (dividerIdx: number) => {
    const session = dragSessionRef.current;
    if (!session || session.divider !== dividerIdx) return;
    playCaliperGrab(false, muted);
    dragSessionRef.current = null;
    setDraggingDivider(null);
    wavePhysicsRef.current.dragging = false;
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
        68,
        34,
        310,
      ),
    [yourLayers],
  );

  const rightCalloutYs = useMemo(
    () =>
      revealed && actual
        ? computeSpacedCenters(finalTrueMidYs, 68, 34, 310)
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
    <div className="relative mx-auto w-full max-w-[760px]">
      <MaterialPatternDefs uid={uid} visuals={visuals} />

      {/* Centered floating SVG + overlay stage (no outer card or drafting mat box) */}
      <div
        className={`relative mx-auto w-full select-none ${
          isDesktop ? 'aspect-[680/376]' : 'aspect-[360/340] max-w-[380px]'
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
              @keyframes cc-slosh-back-${uid} {
                0% {
                  transform: translateX(0px);
                }
                100% {
                  transform: translateX(-144px);
                }
              }
              .cc-slosh-front-${uid} {
                animation: cc-slosh-front-${uid} 4.8s linear infinite;
                will-change: transform;
              }
              .cc-slosh-back-${uid} {
                animation: cc-slosh-back-${uid} 6.6s linear infinite;
                will-change: transform;
              }
              @media (prefers-reduced-motion: reduce) {
                .cc-vessel-bubble-${uid} {
                  display: none;
                  animation: none;
                }
                .cc-slosh-front-${uid},
                .cc-slosh-back-${uid} {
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
              {/* Left callout leader lines (unrevealed: 208 -> 242; revealed: 152 -> yourVesselX - 2) */}
              {yourLayers.map((layer, i) => {
                const calloutY = leftCalloutYs[i] ?? layer.midY;
                const isTouchedByDivider =
                  !revealed &&
                  activeDivider !== null &&
                  (activeDivider === i || activeDivider + 1 === i);
                const isActive = hoveredIndex === i || isTouchedByDivider;

                const xStart = revealed ? 152 : 208;
                const xEnd = revealed ? yourVesselX - 2 : 242;
                const xElbow1 = revealed ? 156 : 216;
                const xElbow2 = revealed ? Math.max(157, xEnd - 4) : 236;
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
                      strokeWidth={isActive ? 1.75 : 1.15}
                      strokeOpacity={isActive ? 1 : 0.85}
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

              {/* Right result callout leader lines (revealed only: 516 -> 528) */}
              {revealed &&
                actual &&
                ingredients.map((ing, i) => {
                  const layerMidY = finalTrueMidYs[i] ?? geo.liquidTop;
                  const calloutY = rightCalloutYs[i] ?? layerMidY;
                  const isActive = hoveredIndex === i;
                  const dPath = buildElbowLeaderPath(
                    516,
                    layerMidY,
                    520,
                    524,
                    528,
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
                        strokeWidth={isActive ? 1.75 : 1.15}
                        strokeOpacity={isActive ? 1 : 0.85}
                      />
                      <circle
                        cx={516}
                        cy={layerMidY}
                        r={isActive ? 2.8 : 2.1}
                        fill={
                          isActive
                            ? 'var(--cc-copper)'
                            : 'var(--cc-border-strong)'
                        }
                      />
                      <circle
                        cx={528}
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
                      x={yourVesselX - 15}
                      y={y + 3.2}
                      textAnchor="end"
                      className="font-mono-num"
                      fontSize="9.5"
                      fontWeight="500"
                      fill="var(--cc-muted)"
                      stroke="var(--cc-canvas)"
                      strokeWidth="3"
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

            {/* Clipped liquid layers */}
            <g clipPath={`url(#${uid}-clip-your)`}>
              {firstVisibleYourIdx !== -1 &&
                yourLayers[firstVisibleYourIdx] &&
                yourLayers[firstVisibleYourIdx].yBot -
                  yourLayers[firstVisibleYourIdx].yTop >=
                  10 &&
                visuals[firstVisibleYourIdx] && (
                  <LiquidSurfaceSlosh
                    uid={uid}
                    layer="back"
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
              {yourLayers.map((layer, i) => {
                const isDimmed =
                  hoveredIndex !== null && hoveredIndex !== i;
                const isFocused = hoveredIndex === i;

                return (
                  <g
                    key={layer.ing.id}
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

              {firstVisibleYourIdx !== -1 &&
                yourLayers[firstVisibleYourIdx] &&
                yourLayers[firstVisibleYourIdx].yBot -
                  yourLayers[firstVisibleYourIdx].yTop >=
                  10 &&
                visuals[firstVisibleYourIdx] && (
                  <LiquidSurfaceSlosh
                    uid={uid}
                    layer="front"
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
                          opacity: isActive ? 1 : 0,
                          transition: prefersReducedMotion
                            ? 'none'
                            : 'opacity var(--ui-dur-fast) var(--ui-ease-out)',
                        }}
                      >
                        <rect
                          x={centerX - 18}
                          y={gripY - 5}
                          width="36"
                          height="10"
                          rx="5"
                          fill="var(--cc-surface-raised)"
                          stroke="var(--cc-copper)"
                          strokeWidth="1.5"
                        />
                        <line
                          x1={centerX - 7}
                          y1={gripY - 1.5}
                          x2={centerX + 7}
                          y2={gripY - 1.5}
                          stroke="var(--cc-copper)"
                          strokeWidth="1.15"
                          strokeLinecap="round"
                        />
                        <line
                          x1={centerX - 7}
                          y1={gripY + 1.5}
                          x2={centerX + 7}
                          y2={gripY + 1.5}
                          stroke="var(--cc-copper)"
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
              y={geo.liquidBottom + 26}
              textAnchor="middle"
              fontSize="12"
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
                {firstVisibleTrueIdx !== -1 &&
                  trueLayers[firstVisibleTrueIdx] &&
                  trueLayers[firstVisibleTrueIdx].yBot -
                    trueLayers[firstVisibleTrueIdx].yTop >=
                    10 &&
                  visuals[firstVisibleTrueIdx] && (
                    <LiquidSurfaceSlosh
                      uid={uid}
                      layer="back"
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
                      layer="front"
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
                y={geo.liquidBottom + 26}
                textAnchor="middle"
                fontSize="12"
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
              const widthPct = ((revealed ? 156 : 216) / geo.viewBoxW) * 100;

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
                      : 'top var(--ui-dur-fast) var(--ui-ease-out), border-color var(--ui-dur-fast) var(--ui-ease-out), background-color var(--ui-dur-fast) var(--ui-ease-out)',
                  }}
                  className="pointer-events-auto absolute flex items-center gap-1.5 rounded-[12px] border bg-[var(--cc-surface)]/80 px-2 py-1.5 shadow-xs backdrop-blur-sm"
                >
                  <PigmentDot
                    visual={visuals[i]}
                    index={i}
                    uid={uid}
                    size={16}
                  />

                  <div className="min-w-0 flex-1">
                    <div
                      className="line-clamp-2 text-[11.5px] font-semibold leading-[1.15]"
                      style={{ color: 'var(--cc-ink)' }}
                    >
                      {ing.name}
                    </div>
                    <p
                      title={ing.descriptor}
                      className="mt-0.5 line-clamp-2 text-[10px] leading-[1.2]"
                      style={{ color: 'var(--cc-ink-secondary)' }}
                    >
                      {ing.descriptor}
                    </p>
                  </div>

                  {!revealed && (
                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        className="font-mono-num min-w-[2.15rem] text-right text-[13px] font-semibold transition-[color] duration-150"
                        style={{
                          color: isTouchedByDivider
                            ? 'var(--cc-copper)'
                            : 'var(--cc-ink)',
                        }}
                      >
                        {currentPct}%
                      </span>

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
                        className="ui-press hit-target-44 flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border transition-[background-color,border-color,color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-40"
                        style={{
                          backgroundColor: isLocked
                            ? 'var(--cc-copper-soft)'
                            : 'transparent',
                          borderColor: isLocked
                            ? 'var(--cc-copper)'
                            : 'var(--cc-border)',
                          color: isLocked
                            ? 'var(--cc-copper)'
                            : 'var(--cc-muted)',
                        }}
                      >
                        {isLocked ? (
                          <Lock
                            size={14}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        ) : (
                          <Unlock
                            size={14}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>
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
              const leftPct = (528 / geo.viewBoxW) * 100;
              const widthPct = (148 / geo.viewBoxW) * 100;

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
                      : 'border-color var(--ui-dur-fast) var(--ui-ease-out)',
                  }}
                  className="pointer-events-auto absolute rounded-[12px] border bg-[var(--cc-surface)]/80 px-2 py-1.5 shadow-xs backdrop-blur-sm"
                >
                  <div className="flex flex-wrap items-center justify-center gap-1 text-[11px] leading-tight">
                    <span
                      className="font-mono-num font-medium"
                      style={{ color: 'var(--cc-ink-secondary)' }}
                    >
                      <span
                        className="font-sans text-[10px] font-normal"
                        style={{ color: 'var(--cc-ink-secondary)' }}
                      >
                        Your{' '}
                      </span>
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
                      <span
                        className="font-sans text-[10px] font-normal"
                        style={{ color: 'var(--cc-ink-secondary)' }}
                      >
                        True{' '}
                      </span>
                      {actualPct ?? '—'}%
                    </span>
                  </div>

                  {deltaInfo && (
                    <div className="mt-1 flex justify-center">
                      <span
                        className="ui-badge-pop font-mono-num inline-flex items-center gap-1 rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: deltaInfo.bg,
                          color: deltaInfo.fg,
                        }}
                      >
                        {deltaInfo.isExact && (
                          <Check
                            size={11}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        )}
                        {deltaInfo.label}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Accessible HTML Overlay Copper Caliper Handles (>= 44x44px hit targets) */}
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

            return (
              <div
                key={`handle-${ingAbove.id}-${ingBelow.id}`}
                role="slider"
                tabIndex={0}
                aria-label={`Adjust boundary between ${ingAbove.name} and ${ingBelow.name}`}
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
                  aria-hidden="true"
                  className={`flex h-[20px] w-[30px] items-center justify-center rounded-full border shadow-sm transition-[transform,background-color,border-color] duration-150 ${
                    prefersReducedMotion
                      ? ''
                      : isCaliperActive
                        ? 'scale-105'
                        : 'group-hover:scale-105'
                  }`}
                  style={{
                    backgroundColor: isDragging
                      ? 'var(--cc-copper)'
                      : isCaliperActive
                        ? 'var(--cc-copper-soft)'
                        : 'var(--cc-surface-raised)',
                    borderColor: 'var(--cc-copper)',
                    color: isDragging
                      ? 'var(--cc-primary-ink)'
                      : 'var(--cc-copper)',
                  }}
                >
                  {bothLocked ? (
                    <Lock size={11} strokeWidth={1.75} />
                  ) : (
                    <svg
                      width="14"
                      height="10"
                      viewBox="0 0 14 10"
                      fill="none"
                      aria-hidden="true"
                    >
                      <line
                        x1="2"
                        y1="3"
                        x2="12"
                        y2="3"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                      <line
                        x1="2"
                        y1="7"
                        x2="12"
                        y2="7"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </span>
              </div>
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

      {/* MOBILE COMPACT TRANSLUCENT MICRO-LEGEND (< 640px) */}
      {!isDesktop && (
        <div
          role="list"
          aria-label="Formula ingredients"
          className="mt-2 grid grid-cols-1 gap-1.5 min-[520px]:grid-cols-2"
        >
          {ingredients.map((ing, i) => {
            const currentPct = guess[i] ?? 0;
            const actualPct = actual?.[i];
            const isLocked = Boolean(locked[i]);
            const canToggleLock = isLocked || unlockedCount > 2;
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
                className="flex min-h-[44px] items-center justify-between gap-2 rounded-[12px] border bg-[var(--cc-surface)]/80 px-2.5 py-1.5 backdrop-blur-sm transition-[border-color,background-color] duration-150"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <PigmentDot
                    visual={visuals[i]}
                    index={i}
                    uid={uid}
                    size={16}
                  />
                  <span
                    className="truncate text-[13px] font-semibold"
                    style={{ color: 'var(--cc-ink)' }}
                  >
                    {ing.name}
                  </span>
                </div>

                {!revealed ? (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className="font-mono-num min-w-[2.5rem] text-right text-[14px] font-semibold transition-[color] duration-150"
                      style={{
                        color: isTouchedByDivider
                          ? 'var(--cc-copper)'
                          : 'var(--cc-ink)',
                      }}
                    >
                      {currentPct}%
                    </span>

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
                      className="ui-press hit-target-44 flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] border transition-[background-color,border-color,color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-40"
                      style={{
                        backgroundColor: isLocked
                          ? 'var(--cc-copper-soft)'
                          : 'transparent',
                        borderColor: isLocked
                          ? 'var(--cc-copper)'
                          : 'var(--cc-border)',
                        color: isLocked
                          ? 'var(--cc-copper)'
                          : 'var(--cc-muted)',
                      }}
                    >
                      {isLocked ? (
                        <Lock
                          size={14}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      ) : (
                        <Unlock
                          size={14}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>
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
                        className="ui-badge-pop font-mono-num inline-flex items-center gap-0.5 rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: deltaInfo.bg,
                          color: deltaInfo.fg,
                        }}
                      >
                        {deltaInfo.isExact && (
                          <Check
                            size={11}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        )}
                        {deltaInfo.label}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
