import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import type { Ingredient, LayerPattern } from '../types/game';
import { redistributeLayers } from '../lib/scoring';
import { playTickSound } from '../lib/audio';

export interface ConcoctVesselProps {
  ingredients: Ingredient[];
  guess: number[];
  actual?: number[];
  revealed: boolean;
  locked: boolean[];
  onChangeGuess: (next: number[]) => void;
  onFirstInteract?: () => void;
  muted: boolean;
  hoveredIndex: number | null;
  onHoverIndex: (idx: number | null) => void;
  onActiveDividerChange?: (divider: number | null) => void;
}

const VIEWBOX_W = 440;
const VIEWBOX_H = 384;
const SINGLE_VESSEL_W = 156;
const TWIN_VESSEL_W = 128;
const LIQUID_TOP = 34;
const LIQUID_BOTTOM = 334;
const LIQUID_HEIGHT = LIQUID_BOTTOM - LIQUID_TOP; // 300 units -> 3 units per 1%

const SINGLE_VESSEL_X = (VIEWBOX_W - SINGLE_VESSEL_W) / 2; // 142..298
const LEFT_VESSEL_X = 52; // 52..180
const RIGHT_VESSEL_X = 252; // 252..380

const MAJOR_TICKS = [0, 25, 50, 75, 100] as const;
const MINOR_TICKS = [10, 20, 30, 40, 60, 70, 80, 90] as const;

const MICRO_BUBBLES = [
  { id: 'b1', offsetX: 34, startY: LIQUID_BOTTOM - 26, r: 1.7, dur: '5.6s', delay: '0s' },
  { id: 'b2', offsetX: 112, startY: LIQUID_BOTTOM - 48, r: 1.4, dur: '6.8s', delay: '-2.3s' },
  { id: 'b3', offsetX: 74, startY: LIQUID_BOTTOM - 16, r: 2.0, dur: '7.4s', delay: '-4.2s' },
] as const;

interface WaveState {
  divider: number | null;
  c1: number;
  c2: number;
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

function wrapVesselLabel(
  name: string,
  allowTwoLines: boolean,
  maxLine = 16,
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

function getPatternUrl(pattern: LayerPattern, uid: string): string | null {
  if (pattern === 'solid') return null;
  return `url(#${uid}-pat-${pattern})`;
}

export const ConcoctVessel: React.FC<ConcoctVesselProps> = ({
  ingredients,
  guess,
  actual,
  revealed,
  locked,
  onChangeGuess,
  onFirstInteract,
  muted,
  hoveredIndex,
  onHoverIndex,
  onActiveDividerChange,
}) => {
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/:/g, ''), [rawId]);
  const svgRef = useRef<SVGSVGElement | null>(null);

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

  // Active dragging and hovering divider indices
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

  // Clean up meniscus rAF on unmount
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
        // Settles smoothly back to flat within ~400ms on release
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
      // Cubic ease-out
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

  // Reset drag state if round becomes revealed
  useEffect(() => {
    if (revealed) {
      setDraggingDivider(null);
      setHoveredDivider(null);
      dragSessionRef.current = null;
      wavePhysicsRef.current.dragging = false;
    }
  }, [revealed]);

  const yourVesselX =
    SINGLE_VESSEL_X + (LEFT_VESSEL_X - SINGLE_VESSEL_X) * revealProgress;
  const yourVesselW =
    SINGLE_VESSEL_W + (TWIN_VESSEL_W - SINGLE_VESSEL_W) * revealProgress;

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
    const scale = Math.min(rect.width / VIEWBOX_W, rect.height / VIEWBOX_H);
    const liquidPxHeight = LIQUID_HEIGHT * scale;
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
      playTickSound(muted);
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

  // Compute liquid geometry for Your Formula vessel
  const yourLayers = useMemo(() => {
    let cursorY = LIQUID_TOP;
    return ingredients.map((ing, i) => {
      const pct = guess[i] ?? 0;
      const h = (pct / 100) * LIQUID_HEIGHT;
      const yTop = cursorY;
      const yBot = cursorY + h;
      cursorY = yBot;

      const topIsWave = wave.divider === i - 1;
      const botIsWave = wave.divider === i;

      return {
        ing,
        pct,
        yTop,
        yBot,
        midY: (yTop + yBot) / 2,
        path: buildLayerPath(
          yourVesselX,
          yourVesselW,
          yTop,
          yBot,
          topIsWave ? wave.c1 : 0,
          topIsWave ? wave.c2 : 0,
          botIsWave ? wave.c1 : 0,
          botIsWave ? wave.c2 : 0,
        ),
      };
    });
  }, [ingredients, guess, wave, yourVesselX, yourVesselW]);

  // Compute liquid geometry for True Composition vessel (animates from bottom up)
  const trueLayers = useMemo(() => {
    if (!revealed || !actual) return [];
    const totalFillHeight = LIQUID_HEIGHT * revealProgress;
    let cursorY = LIQUID_BOTTOM - totalFillHeight;

    return ingredients.map((ing, i) => {
      const pct = actual[i] ?? 0;
      const h = (pct / 100) * totalFillHeight;
      const yTop = cursorY;
      const yBot = cursorY + h;
      cursorY = yBot;

      return {
        ing,
        pct,
        yTop,
        yBot,
        midY: (yTop + yBot) / 2,
        path: buildLayerPath(
          RIGHT_VESSEL_X,
          TWIN_VESSEL_W,
          yTop,
          yBot,
          0,
          0,
          0,
          0,
        ),
      };
    });
  }, [revealed, actual, revealProgress, ingredients]);

  return (
    <div
      className="relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[12px] border px-2 py-3 sm:px-4 sm:py-4"
      style={{
        backgroundColor: 'var(--cc-surface-subtle)',
        borderColor: 'var(--cc-border)',
      }}
    >
      {/* Subtle archival SVG millimeter grid mat */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
      >
        <defs>
          <pattern
            id={`${uid}-mat-grid`}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="var(--cc-mat-grid)"
              strokeWidth="0.75"
            />
            <path
              d="M 12 0 L 12 24 M 0 12 L 24 12"
              fill="none"
              stroke="var(--cc-mat-grid)"
              strokeWidth="0.4"
              strokeOpacity="0.65"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${uid}-mat-grid)`} />
      </svg>

      {/* Framing corner drafting ticks */}
      <svg
        aria-hidden="true"
        width="12"
        height="12"
        viewBox="0 0 12 12"
        className="pointer-events-none absolute top-2.5 left-2.5"
      >
        <path
          d="M 1 11 L 1 1 L 11 1"
          fill="none"
          stroke="var(--cc-border-strong)"
          strokeWidth="1.15"
          strokeOpacity="0.75"
        />
      </svg>
      <svg
        aria-hidden="true"
        width="12"
        height="12"
        viewBox="0 0 12 12"
        className="pointer-events-none absolute top-2.5 right-2.5"
      >
        <path
          d="M 1 1 L 11 1 L 11 11"
          fill="none"
          stroke="var(--cc-border-strong)"
          strokeWidth="1.15"
          strokeOpacity="0.75"
        />
      </svg>
      <svg
        aria-hidden="true"
        width="12"
        height="12"
        viewBox="0 0 12 12"
        className="pointer-events-none absolute bottom-2.5 left-2.5"
      >
        <path
          d="M 1 1 L 1 11 L 11 11"
          fill="none"
          stroke="var(--cc-border-strong)"
          strokeWidth="1.15"
          strokeOpacity="0.75"
        />
      </svg>
      <svg
        aria-hidden="true"
        width="12"
        height="12"
        viewBox="0 0 12 12"
        className="pointer-events-none absolute bottom-2.5 right-2.5"
      >
        <path
          d="M 11 1 L 11 11 L 1 11"
          fill="none"
          stroke="var(--cc-border-strong)"
          strokeWidth="1.15"
          strokeOpacity="0.75"
        />
      </svg>

      {/* Proportional vessel stage */}
      <div className="relative mx-auto aspect-[440/384] w-full max-w-[460px] select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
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
                  transform: translateY(-210px);
                  opacity: 0;
                }
              }
              .cc-vessel-bubble-${uid} {
                animation-name: cc-bubble-rise-${uid};
                animation-timing-function: linear;
                animation-iteration-count: infinite;
              }
              @media (prefers-reduced-motion: reduce) {
                .cc-vessel-bubble-${uid} {
                  display: none;
                  animation: none;
                }
              }
            `}</style>

            {/* Glass interior clip paths */}
            <clipPath id={`${uid}-clip-your`}>
              <rect
                x={yourVesselX}
                y={LIQUID_TOP}
                width={yourVesselW}
                height={LIQUID_HEIGHT}
                rx="14"
              />
              <rect
                x={yourVesselX}
                y={LIQUID_TOP}
                width={yourVesselW}
                height="24"
              />
            </clipPath>

            <clipPath id={`${uid}-clip-true`}>
              <rect
                x={RIGHT_VESSEL_X}
                y={LIQUID_TOP}
                width={TWIN_VESSEL_W}
                height={LIQUID_HEIGHT}
                rx="14"
              />
              <rect
                x={RIGHT_VESSEL_X}
                y={LIQUID_TOP}
                width={TWIN_VESSEL_W}
                height="24"
              />
            </clipPath>

            {/* Borosilicate specular sheen */}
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

            {/* Color-blind-safe texture overlays */}
            <pattern
              id={`${uid}-pat-dots`}
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
            >
              <circle
                cx="4"
                cy="4"
                r="1.4"
                fill="currentColor"
                fillOpacity="0.22"
                style={{ color: 'var(--cc-ink)' }}
              />
            </pattern>

            <pattern
              id={`${uid}-pat-stripes`}
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(42)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke="white"
                strokeWidth="1.5"
                strokeOpacity="0.24"
              />
            </pattern>

            <pattern
              id={`${uid}-pat-stipple`}
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
            >
              <circle
                cx="2"
                cy="2"
                r="0.9"
                fill="white"
                fillOpacity="0.3"
              />
              <circle
                cx="6"
                cy="6"
                r="0.9"
                fill="white"
                fillOpacity="0.24"
              />
            </pattern>

            <pattern
              id={`${uid}-pat-crosshatch`}
              width="9"
              height="9"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 0 9 L 9 0 M 0 0 L 9 9"
                stroke="white"
                strokeWidth="1"
                strokeOpacity="0.2"
              />
            </pattern>
          </defs>

          {/* LEFT / YOUR FORMULA VESSEL GROUP */}
          <g>
            {/* Engraved elliptical bench shadow underneath vessel base */}
            <g aria-hidden="true">
              <ellipse
                cx={yourVesselX + yourVesselW / 2}
                cy={LIQUID_BOTTOM + 8}
                rx={yourVesselW * 0.45}
                ry="4.5"
                fill="var(--cc-ink)"
                fillOpacity="0.08"
              />
              <ellipse
                cx={yourVesselX + yourVesselW / 2}
                cy={LIQUID_BOTTOM + 7.5}
                rx={yourVesselW * 0.3}
                ry="2.2"
                fill="var(--cc-ink)"
                fillOpacity="0.06"
              />
            </g>

            {/* Graduation Scale Ticks along left rim */}
            <g aria-hidden="true">
              {MINOR_TICKS.map((tick) => {
                const y = LIQUID_TOP + (tick / 100) * LIQUID_HEIGHT;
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
                const y = LIQUID_TOP + (tick / 100) * LIQUID_HEIGHT;
                return (
                  <g key={`major-${tick}`}>
                    <line
                      x1={yourVesselX - 13}
                      y1={y}
                      x2={yourVesselX - 3}
                      y2={y}
                      stroke="var(--cc-ink-secondary)"
                      strokeWidth="1.25"
                    />
                    <text
                      x={yourVesselX - 17}
                      y={y + 3.5}
                      textAnchor="end"
                      className="font-mono-num"
                      fontSize="10"
                      fontWeight="500"
                      fill="var(--cc-muted)"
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
              y={LIQUID_TOP}
              width={yourVesselW}
              height={LIQUID_HEIGHT}
              rx="14"
              fill="var(--cc-glass-bg)"
            />

            {/* Clipped liquid layers */}
            <g clipPath={`url(#${uid}-clip-your)`}>
              {yourLayers.map((layer, i) => {
                const patUrl = getPatternUrl(layer.ing.pattern, uid);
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
                      fill={`var(--cc-pigment-${layer.ing.color})`}
                    />
                    {patUrl && (
                      <path
                        d={layer.path}
                        fill={patUrl}
                        pointerEvents="none"
                      />
                    )}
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

              {/* Subtle rising micro-bubbles (omitted in reveal & reduced motion) */}
              {!revealed && !prefersReducedMotion && (
                <g aria-hidden="true" pointerEvents="none">
                  {MICRO_BUBBLES.map((b) => (
                    <circle
                      key={b.id}
                      cx={yourVesselX + b.offsetX}
                      cy={b.startY}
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
                const y = LIQUID_TOP + (cum / 100) * LIQUID_HEIGHT;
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
                y={LIQUID_TOP}
                width={yourVesselW}
                height={LIQUID_HEIGHT}
                fill={`url(#${uid}-glass-spec)`}
                pointerEvents="none"
              />

              {/* Double-rimmed inner glass edge reflection */}
              <path
                d={`
                  M ${yourVesselX + 3.5} ${LIQUID_TOP + 2}
                  L ${yourVesselX + 3.5} ${LIQUID_BOTTOM - 14}
                  Q ${yourVesselX + 3.5} ${LIQUID_BOTTOM - 3.5}, ${yourVesselX + 14} ${LIQUID_BOTTOM - 3.5}
                `}
                fill="none"
                stroke="var(--cc-glass-spec)"
                strokeWidth="1.25"
                strokeLinecap="round"
                pointerEvents="none"
              />
            </g>

            {/* Full-width direct liquid meniscus drag strips (156x30 centered on y) */}
            {!revealed &&
              ingredients.slice(0, -1).map((ingAbove, d) => {
                const ingBelow = ingredients[d + 1];
                const cum = cumulativeGuess[d] ?? 0;
                const y = LIQUID_TOP + (cum / 100) * LIQUID_HEIGHT;
                return (
                  <rect
                    key={`liquid-drag-${ingAbove.id}-${ingBelow.id}`}
                    x={SINGLE_VESSEL_X}
                    y={y - 15}
                    width={SINGLE_VESSEL_W}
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
            {yourLayers.map((layer) => {
              const showLabel = layer.pct >= 11;
              const allowTwoLines = layer.pct >= 20;
              const lines = wrapVesselLabel(
                layer.ing.name,
                allowTwoLines,
                revealed ? 16 : 18,
              );
              const inkVar = `var(--cc-pigment-${layer.ing.color}-ink)`;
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
                      fill={inkVar}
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
                    fill={inkVar}
                  >
                    {layer.pct}%
                  </text>
                </g>
              );
            })}

            {/* Borosilicate cylinder silhouette & double-rimmed pouring lip */}
            <path
              d={`
                M ${yourVesselX - 6} ${LIQUID_TOP - 8}
                Q ${yourVesselX} ${LIQUID_TOP - 8}, ${yourVesselX} ${LIQUID_TOP}
                L ${yourVesselX} ${LIQUID_BOTTOM - 14}
                Q ${yourVesselX} ${LIQUID_BOTTOM}, ${yourVesselX + 14} ${LIQUID_BOTTOM}
                L ${yourVesselX + yourVesselW - 14} ${LIQUID_BOTTOM}
                Q ${yourVesselX + yourVesselW} ${LIQUID_BOTTOM}, ${yourVesselX + yourVesselW} ${LIQUID_BOTTOM - 14}
                L ${yourVesselX + yourVesselW} ${LIQUID_TOP}
                Q ${yourVesselX + yourVesselW} ${LIQUID_TOP - 8}, ${yourVesselX + yourVesselW + 6} ${LIQUID_TOP - 8}
              `}
              fill="none"
              stroke="var(--cc-glass-rim)"
              strokeWidth="2.25"
              strokeLinecap="round"
              pointerEvents="none"
            />

            {/* Top double-rimmed glass lip */}
            <line
              x1={yourVesselX - 5}
              y1={LIQUID_TOP - 8}
              x2={yourVesselX + yourVesselW + 5}
              y2={LIQUID_TOP - 8}
              stroke="var(--cc-glass-rim)"
              strokeWidth="1.5"
              strokeOpacity="0.65"
              pointerEvents="none"
            />
            <line
              x1={yourVesselX - 3}
              y1={LIQUID_TOP - 5.5}
              x2={yourVesselX + yourVesselW + 3}
              y2={LIQUID_TOP - 5.5}
              stroke="var(--cc-glass-spec)"
              strokeWidth="1.15"
              pointerEvents="none"
            />

            {/* Foot / heavy glass base */}
            <path
              d={`
                M ${yourVesselX + 12} ${LIQUID_BOTTOM + 2}
                L ${yourVesselX + yourVesselW - 12} ${LIQUID_BOTTOM + 2}
              `}
              stroke="var(--cc-glass-rim)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeOpacity="0.5"
              pointerEvents="none"
            />

            {/* Vessel Caption (only shown in twin-vessel reveal mode) */}
            <text
              x={yourVesselX + yourVesselW / 2}
              y={LIQUID_BOTTOM + 26}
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
                const y = LIQUID_TOP + (cum / 100) * LIQUID_HEIGHT;
                const isActive = activeDivider === d;
                const lane = dividerLanes[d] ?? 0;
                const xEnd = SINGLE_VESSEL_X + SINGLE_VESSEL_W + 18 + lane * 34;
                return (
                  <line
                    key={`caliper-stem-${d}`}
                    x1={SINGLE_VESSEL_X + SINGLE_VESSEL_W + 2}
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
                  LIQUID_TOP + ((cumulativeGuess[d] ?? 0) / 100) * LIQUID_HEIGHT;
                const yRight =
                  LIQUID_TOP +
                  ((cumulativeActual[d] ?? 0) / 100) * LIQUID_HEIGHT;
                const isHighlighted =
                  hoveredIndex === d || hoveredIndex === d + 1;
                return (
                  <line
                    key={`bridge-${d}`}
                    x1={yourVesselX + yourVesselW + 4}
                    y1={yLeft}
                    x2={RIGHT_VESSEL_X - 4}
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
              {/* Engraved elliptical bench shadow */}
              <g aria-hidden="true">
                <ellipse
                  cx={RIGHT_VESSEL_X + TWIN_VESSEL_W / 2}
                  cy={LIQUID_BOTTOM + 8}
                  rx={TWIN_VESSEL_W * 0.45}
                  ry="4.5"
                  fill="var(--cc-ink)"
                  fillOpacity="0.08"
                />
                <ellipse
                  cx={RIGHT_VESSEL_X + TWIN_VESSEL_W / 2}
                  cy={LIQUID_BOTTOM + 7.5}
                  rx={TWIN_VESSEL_W * 0.3}
                  ry="2.2"
                  fill="var(--cc-ink)"
                  fillOpacity="0.06"
                />
              </g>

              <rect
                x={RIGHT_VESSEL_X}
                y={LIQUID_TOP}
                width={TWIN_VESSEL_W}
                height={LIQUID_HEIGHT}
                rx="14"
                fill="var(--cc-glass-bg)"
              />

              <g clipPath={`url(#${uid}-clip-true)`}>
                {trueLayers.map((layer, i) => {
                  const patUrl = getPatternUrl(layer.ing.pattern, uid);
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
                        fill={`var(--cc-pigment-${layer.ing.color})`}
                      />
                      {patUrl && (
                        <path
                          d={layer.path}
                          fill={patUrl}
                          pointerEvents="none"
                        />
                      )}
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

                {/* Interface hairlines */}
                {trueLayers.slice(0, -1).map((layer, d) => (
                  <line
                    key={`true-div-${d}`}
                    x1={RIGHT_VESSEL_X}
                    y1={layer.yBot}
                    x2={RIGHT_VESSEL_X + TWIN_VESSEL_W}
                    y2={layer.yBot}
                    stroke="rgba(20, 18, 16, 0.32)"
                    strokeWidth="1.15"
                    pointerEvents="none"
                  />
                ))}

                {/* Specular highlight */}
                <rect
                  x={RIGHT_VESSEL_X}
                  y={LIQUID_TOP}
                  width={TWIN_VESSEL_W}
                  height={LIQUID_HEIGHT}
                  fill={`url(#${uid}-glass-spec)`}
                  pointerEvents="none"
                />

                {/* Double-rimmed inner glass edge reflection */}
                <path
                  d={`
                    M ${RIGHT_VESSEL_X + 3.5} ${LIQUID_TOP + 2}
                    L ${RIGHT_VESSEL_X + 3.5} ${LIQUID_BOTTOM - 14}
                    Q ${RIGHT_VESSEL_X + 3.5} ${LIQUID_BOTTOM - 3.5}, ${RIGHT_VESSEL_X + 14} ${LIQUID_BOTTOM - 3.5}
                  `}
                  fill="none"
                  stroke="var(--cc-glass-spec)"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  pointerEvents="none"
                />
              </g>

              {/* Anti-collision interior labels */}
              {trueLayers.map((layer) => {
                const showLabel = layer.pct >= 11 && revealProgress > 0.72;
                const allowTwoLines = layer.pct >= 20;
                const lines = wrapVesselLabel(layer.ing.name, allowTwoLines, 16);
                const inkVar = `var(--cc-pigment-${layer.ing.color}-ink)`;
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
                        x={RIGHT_VESSEL_X + TWIN_VESSEL_W / 2}
                        y={topY + li * 11.5}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="600"
                        fill={inkVar}
                      >
                        {line}
                      </text>
                    ))}
                    <text
                      x={RIGHT_VESSEL_X + TWIN_VESSEL_W / 2}
                      y={pctY}
                      textAnchor="middle"
                      className="font-mono-num"
                      fontSize="12"
                      fontWeight="600"
                      fill={inkVar}
                    >
                      {layer.pct}%
                    </text>
                  </g>
                );
              })}

              {/* Borosilicate silhouette */}
              <path
                d={`
                  M ${RIGHT_VESSEL_X - 6} ${LIQUID_TOP - 8}
                  Q ${RIGHT_VESSEL_X} ${LIQUID_TOP - 8}, ${RIGHT_VESSEL_X} ${LIQUID_TOP}
                  L ${RIGHT_VESSEL_X} ${LIQUID_BOTTOM - 14}
                  Q ${RIGHT_VESSEL_X} ${LIQUID_BOTTOM}, ${RIGHT_VESSEL_X + 14} ${LIQUID_BOTTOM}
                  L ${RIGHT_VESSEL_X + TWIN_VESSEL_W - 14} ${LIQUID_BOTTOM}
                  Q ${RIGHT_VESSEL_X + TWIN_VESSEL_W} ${LIQUID_BOTTOM}, ${RIGHT_VESSEL_X + TWIN_VESSEL_W} ${LIQUID_BOTTOM - 14}
                  L ${RIGHT_VESSEL_X + TWIN_VESSEL_W} ${LIQUID_TOP}
                  Q ${RIGHT_VESSEL_X + TWIN_VESSEL_W} ${LIQUID_TOP - 8}, ${RIGHT_VESSEL_X + TWIN_VESSEL_W + 6} ${LIQUID_TOP - 8}
                `}
                fill="none"
                stroke="var(--cc-glass-rim)"
                strokeWidth="2.25"
                strokeLinecap="round"
                pointerEvents="none"
              />
              <line
                x1={RIGHT_VESSEL_X - 5}
                y1={LIQUID_TOP - 8}
                x2={RIGHT_VESSEL_X + TWIN_VESSEL_W + 5}
                y2={LIQUID_TOP - 8}
                stroke="var(--cc-glass-rim)"
                strokeWidth="1.5"
                strokeOpacity="0.65"
                pointerEvents="none"
              />
              <line
                x1={RIGHT_VESSEL_X - 3}
                y1={LIQUID_TOP - 5.5}
                x2={RIGHT_VESSEL_X + TWIN_VESSEL_W + 3}
                y2={LIQUID_TOP - 5.5}
                stroke="var(--cc-glass-spec)"
                strokeWidth="1.15"
                pointerEvents="none"
              />
              <path
                d={`
                  M ${RIGHT_VESSEL_X + 12} ${LIQUID_BOTTOM + 2}
                  L ${RIGHT_VESSEL_X + TWIN_VESSEL_W - 12} ${LIQUID_BOTTOM + 2}
                `}
                stroke="var(--cc-glass-rim)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeOpacity="0.5"
                pointerEvents="none"
              />

              <text
                x={RIGHT_VESSEL_X + TWIN_VESSEL_W / 2}
                y={LIQUID_BOTTOM + 26}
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

        {/* Accessible HTML Overlay Copper Caliper Handles (>= 44x44px hit targets) */}
        {!revealed &&
          ingredients.slice(0, -1).map((ingAbove, d) => {
            const ingBelow = ingredients[d + 1];
            const cumPct = cumulativeGuess[d] ?? 0;
            const ySvg = LIQUID_TOP + (cumPct / 100) * LIQUID_HEIGHT;
            const topPct = (ySvg / VIEWBOX_H) * 100;
            const lane = dividerLanes[d] ?? 0;
            const leftPct =
              ((SINGLE_VESSEL_X + SINGLE_VESSEL_W + 30 + lane * 34) /
                VIEWBOX_W) *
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
                {/* Visual copper caliper pill */}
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
            className="pointer-events-none absolute right-2 z-40 max-w-[172px] rounded-[10px] border px-2.5 py-1.5 shadow-sm"
            style={{
              top: `clamp(8px, calc(${
                ((LIQUID_TOP +
                  ((cumulativeGuess[draggingDivider] ?? 0) / 100) *
                    LIQUID_HEIGHT) /
                  VIEWBOX_H) *
                100
              }% - 58px), calc(100% - 62px))`,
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
    </div>
  );
};
