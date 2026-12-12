import { type CSSProperties, useEffect, useRef } from 'react';
import type { ThemeMode } from '../types/game';

export interface AmbientLabSceneProps {
  theme: ThemeMode;
  dragActive: boolean;
  revealPulse: number;
}

type ParticleKind = 'mote' | 'bubble' | 'ember';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  swayAmp: number;
  swayFreq: number;
  radius: number;
  alpha: number;
  depth: number;
  kind: ParticleKind;
}

interface LightBeam {
  xRatio: number;
  topWidthRatio: number;
  bottomWidthRatio: number;
  tilt: number;
  speed: number;
  phase: number;
  baseAlpha: number;
  tint: 'primary' | 'secondary';
}

interface RevealWave {
  startTime: number;
  duration: number;
}

interface ObservatoryStar {
  cx: number;
  cy: number;
  r: number;
  dur: string;
  delay: string;
  tint: 'ivory' | 'cyan';
}

const PARTICLE_COUNT = 68;
const WAVE_DURATION_MS = 900;

const LIGHT_BEAMS: LightBeam[] = [
  {
    xRatio: 0.16,
    topWidthRatio: 0.11,
    bottomWidthRatio: 0.24,
    tilt: 0.22,
    speed: 0.18,
    phase: 0.0,
    baseAlpha: 0.11,
    tint: 'primary',
  },
  {
    xRatio: 0.42,
    topWidthRatio: 0.08,
    bottomWidthRatio: 0.19,
    tilt: 0.26,
    speed: 0.14,
    phase: 1.7,
    baseAlpha: 0.085,
    tint: 'secondary',
  },
  {
    xRatio: 0.68,
    topWidthRatio: 0.1,
    bottomWidthRatio: 0.22,
    tilt: 0.2,
    speed: 0.16,
    phase: 3.1,
    baseAlpha: 0.095,
    tint: 'primary',
  },
  {
    xRatio: 0.87,
    topWidthRatio: 0.06,
    bottomWidthRatio: 0.15,
    tilt: 0.24,
    speed: 0.21,
    phase: 4.5,
    baseAlpha: 0.065,
    tint: 'secondary',
  },
];

const OBSERVATORY_STARS: ObservatoryStar[] = [
  { cx: 78, cy: 52, r: 1.3, dur: '4.2s', delay: '0.2s', tint: 'ivory' },
  { cx: 164, cy: 118, r: 0.9, dur: '5.6s', delay: '1.1s', tint: 'cyan' },
  { cx: 248, cy: 66, r: 1.5, dur: '4.8s', delay: '2.3s', tint: 'ivory' },
  { cx: 332, cy: 146, r: 1.0, dur: '6.1s', delay: '0.6s', tint: 'cyan' },
  { cx: 418, cy: 44, r: 1.2, dur: '5.0s', delay: '1.8s', tint: 'ivory' },
  { cx: 512, cy: 96, r: 1.6, dur: '4.5s', delay: '2.9s', tint: 'cyan' },
  { cx: 598, cy: 174, r: 0.85, dur: '6.4s', delay: '0.4s', tint: 'ivory' },
  { cx: 684, cy: 58, r: 1.1, dur: '5.2s', delay: '1.5s', tint: 'ivory' },
  { cx: 772, cy: 128, r: 1.4, dur: '4.7s', delay: '2.1s', tint: 'cyan' },
  { cx: 866, cy: 48, r: 0.95, dur: '5.9s', delay: '0.9s', tint: 'ivory' },
  { cx: 954, cy: 110, r: 1.5, dur: '4.3s', delay: '3.2s', tint: 'cyan' },
  { cx: 1038, cy: 72, r: 1.0, dur: '6.0s', delay: '1.3s', tint: 'ivory' },
  { cx: 1124, cy: 158, r: 1.3, dur: '5.1s', delay: '2.5s', tint: 'cyan' },
  { cx: 1216, cy: 64, r: 1.7, dur: '4.4s', delay: '0.7s', tint: 'ivory' },
  { cx: 1294, cy: 132, r: 0.9, dur: '5.7s', delay: '1.9s', tint: 'cyan' },
  { cx: 1372, cy: 86, r: 1.25, dur: '4.9s', delay: '2.7s', tint: 'ivory' },
  { cx: 122, cy: 214, r: 1.05, dur: '6.2s', delay: '1.6s', tint: 'cyan' },
  { cx: 294, cy: 236, r: 0.85, dur: '5.4s', delay: '0.3s', tint: 'ivory' },
  { cx: 468, cy: 202, r: 1.2, dur: '4.6s', delay: '2.4s', tint: 'cyan' },
  { cx: 734, cy: 218, r: 0.9, dur: '6.3s', delay: '1.2s', tint: 'ivory' },
  { cx: 992, cy: 196, r: 1.35, dur: '5.3s', delay: '0.8s', tint: 'cyan' },
  { cx: 1180, cy: 226, r: 1.0, dur: '4.8s', delay: '2.0s', tint: 'ivory' },
  { cx: 1344, cy: 204, r: 1.15, dur: '5.8s', delay: '1.4s', tint: 'cyan' },
];

const RULER_TICKS = [
  { label: '100%', pos: 0 },
  { label: null, pos: 12.5 },
  { label: '75%', pos: 25 },
  { label: null, pos: 37.5 },
  { label: '50%', pos: 50 },
  { label: null, pos: 62.5 },
  { label: '25%', pos: 75 },
  { label: null, pos: 87.5 },
  { label: '0%', pos: 100 },
] as const;

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createParticles(width: number, height: number): Particle[] {
  const rand = createSeededRandom(42197);
  const particles: Particle[] = [];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const depth = 0.28 + rand() * 0.72;
    const roll = rand();
    const kind: ParticleKind =
      roll < 0.56 ? 'mote' : roll < 0.84 ? 'bubble' : 'ember';

    particles.push({
      x: rand() * Math.max(width, 1),
      y: rand() * Math.max(height, 1),
      vx: (rand() - 0.5) * 4.5 * depth,
      vy: (7 + rand() * 14) * (0.55 + depth * 0.75),
      phase: rand() * Math.PI * 2,
      swayAmp: (4 + rand() * 11) * depth,
      swayFreq: 0.45 + rand() * 0.85,
      radius:
        kind === 'bubble'
          ? 1.7 + rand() * 2.5 * depth
          : kind === 'ember'
            ? 1.2 + rand() * 1.8 * depth
            : 0.9 + rand() * 2.0 * depth,
      alpha: 0.22 + rand() * 0.45 * depth,
      depth,
      kind,
    });
  }

  return particles;
}

export function AmbientLabScene({
  theme,
  dragActive,
  revealPulse,
}: AmbientLabSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ThemeMode>(theme);
  const dragActiveRef = useRef<boolean>(dragActive);
  const wavesRef = useRef<RevealWave[]>([]);
  const prevRevealPulseRef = useRef<number>(revealPulse);
  const drawStaticRef = useRef<(() => void) | null>(null);

  themeRef.current = theme;
  dragActiveRef.current = dragActive;

  useEffect(() => {
    if (revealPulse > prevRevealPulseRef.current && revealPulse > 0) {
      wavesRef.current.push({
        startTime: performance.now(),
        duration: WAVE_DURATION_MS,
      });
    }
    prevRevealPulseRef.current = revealPulse;
  }, [revealPulse]);

  useEffect(() => {
    drawStaticRef.current?.();
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles = createParticles(width, height);

    let dragMix = dragActiveRef.current ? 1 : 0;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsedSec = 0;

    const resizeCanvas = () => {
      const nextWidth = Math.max(window.innerWidth, 1);
      const nextHeight = Math.max(window.innerHeight, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      const scaleX = nextWidth / Math.max(width, 1);
      const scaleY = nextHeight / Math.max(height, 1);

      for (let i = 0; i < particles.length; i++) {
        particles[i].x *= scaleX;
        particles[i].y *= scaleY;
      }

      width = nextWidth;
      height = nextHeight;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    const drawBeams = (timeSec: number, isDark: boolean, boostMix: number) => {
      for (let i = 0; i < LIGHT_BEAMS.length; i++) {
        const beam = LIGHT_BEAMS[i];
        const breath = 0.78 + 0.22 * Math.sin(timeSec * beam.speed + beam.phase);
        const angleOffset =
          Math.sin(timeSec * beam.speed * 0.7 + beam.phase) * 0.025;

        const topCenterX = width * beam.xRatio + angleOffset * width * 0.35;
        const bottomCenterX =
          topCenterX + height * (beam.tilt + angleOffset * 0.5);

        const halfTop = (width * beam.topWidthRatio) / 2;
        const halfBottom = (width * beam.bottomWidthRatio) / 2;
        const beamHeight = height * 0.92;

        const alpha =
          beam.baseAlpha * breath * (1 + boostMix * 0.22);

        const grad = ctx.createLinearGradient(
          topCenterX,
          0,
          bottomCenterX,
          beamHeight
        );

        if (isDark) {
          if (beam.tint === 'primary') {
            grad.addColorStop(0, `rgba(92, 225, 230, ${(alpha * 0.95).toFixed(4)})`);
            grad.addColorStop(0.55, `rgba(92, 225, 230, ${(alpha * 0.42).toFixed(4)})`);
            grad.addColorStop(1, 'rgba(92, 225, 230, 0)');
          } else {
            grad.addColorStop(0, `rgba(232, 162, 92, ${(alpha * 0.85).toFixed(4)})`);
            grad.addColorStop(0.5, `rgba(218, 138, 72, ${(alpha * 0.34).toFixed(4)})`);
            grad.addColorStop(1, 'rgba(218, 138, 72, 0)');
          }
        } else if (beam.tint === 'primary') {
          grad.addColorStop(0, `rgba(218, 152, 54, ${(alpha * 2.15).toFixed(4)})`);
          grad.addColorStop(0.52, `rgba(206, 138, 48, ${(alpha * 1.05).toFixed(4)})`);
          grad.addColorStop(1, 'rgba(206, 138, 48, 0)');
        } else {
          grad.addColorStop(0, `rgba(42, 138, 132, ${(alpha * 1.75).toFixed(4)})`);
          grad.addColorStop(0.52, `rgba(52, 146, 138, ${(alpha * 0.85).toFixed(4)})`);
          grad.addColorStop(1, 'rgba(52, 146, 138, 0)');
        }

        ctx.save();
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(topCenterX - halfTop, -20);
        ctx.lineTo(topCenterX + halfTop, -20);
        ctx.lineTo(bottomCenterX + halfBottom, beamHeight);
        ctx.lineTo(bottomCenterX - halfBottom, beamHeight);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    };

    const drawWaves = (nowMs: number, isDark: boolean): number[] => {
      const activeWaveYs: number[] = [];
      const nextWaves: RevealWave[] = [];

      for (let i = 0; i < wavesRef.current.length; i++) {
        const wave = wavesRef.current[i];
        const rawProgress = (nowMs - wave.startTime) / wave.duration;
        if (rawProgress >= 1) continue;

        nextWaves.push(wave);
        const eased = 1 - Math.pow(1 - Math.max(0, rawProgress), 2);
        const waveY = height * 1.04 - eased * (height * 1.12);
        const fade = Math.sin(Math.min(1, rawProgress) * Math.PI);
        activeWaveYs.push(waveY);

        const bandRadius = Math.max(height * 0.14, 96);
        const horizGrad = ctx.createLinearGradient(
          0,
          waveY - bandRadius,
          0,
          waveY + bandRadius
        );

        if (isDark) {
          horizGrad.addColorStop(0, 'rgba(92, 225, 230, 0)');
          horizGrad.addColorStop(
            0.46,
            `rgba(92, 225, 230, ${(0.16 * fade).toFixed(4)})`
          );
          horizGrad.addColorStop(
            0.52,
            `rgba(240, 186, 114, ${(0.13 * fade).toFixed(4)})`
          );
          horizGrad.addColorStop(1, 'rgba(92, 225, 230, 0)');
        } else {
          horizGrad.addColorStop(0, 'rgba(42, 138, 132, 0)');
          horizGrad.addColorStop(
            0.46,
            `rgba(42, 138, 132, ${(0.26 * fade).toFixed(4)})`
          );
          horizGrad.addColorStop(
            0.54,
            `rgba(206, 122, 52, ${(0.24 * fade).toFixed(4)})`
          );
          horizGrad.addColorStop(1, 'rgba(206, 122, 52, 0)');
        }

        ctx.fillStyle = horizGrad;
        ctx.fillRect(0, waveY - bandRadius, width, bandRadius * 2);

        const radialGrad = ctx.createRadialGradient(
          width * 0.5,
          waveY,
          8,
          width * 0.5,
          waveY,
          Math.max(width * 0.42, 220)
        );
        if (isDark) {
          radialGrad.addColorStop(
            0,
            `rgba(142, 240, 244, ${(0.18 * fade).toFixed(4)})`
          );
          radialGrad.addColorStop(1, 'rgba(92, 225, 230, 0)');
        } else {
          radialGrad.addColorStop(
            0,
            `rgba(218, 152, 58, ${(0.32 * fade).toFixed(4)})`
          );
          radialGrad.addColorStop(1, 'rgba(42, 138, 132, 0)');
        }

        ctx.fillStyle = radialGrad;
        ctx.fillRect(0, waveY - bandRadius, width, bandRadius * 2);
      }

      wavesRef.current = nextWaves;
      return activeWaveYs;
    };

    const drawParticles = (
      timeSec: number,
      isDark: boolean,
      boostMix: number,
      waveYs: number[]
    ) => {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        let waveBoost = 0;
        for (let w = 0; w < waveYs.length; w++) {
          const dist = Math.abs(p.y - waveYs[w]);
          if (dist < 110) {
            const strength = 1 - dist / 110;
            if (strength > waveBoost) waveBoost = strength;
          }
        }

        const shimmer =
          0.78 + 0.22 * Math.sin(timeSec * 1.9 + p.phase * 1.7);
        const themeAlphaBoost = isDark ? 1 : 1.38;
        const alpha = Math.min(
          0.94,
          p.alpha * shimmer * themeAlphaBoost * (1 + boostMix * 0.42 + waveBoost * 0.85)
        );
        const r =
          p.radius * (isDark ? 1 : 1.1) * (1 + boostMix * 0.14 + waveBoost * 0.35);

        if (p.kind === 'bubble') {
          const strokeColor = isDark
            ? `rgba(146, 234, 240, ${(alpha * 0.78).toFixed(3)})`
            : `rgba(38, 120, 114, ${(alpha * 0.88).toFixed(3)})`;
          const fillColor = isDark
            ? `rgba(92, 225, 230, ${(alpha * 0.14).toFixed(3)})`
            : `rgba(255, 252, 242, ${(alpha * 0.42).toFixed(3)})`;

          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fillStyle = fillColor;
          ctx.fill();
          ctx.lineWidth = isDark ? 0.85 : 1.15;
          ctx.strokeStyle = strokeColor;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(p.x - r * 0.3, p.y - r * 0.3, Math.max(0.55, r * 0.24), 0, Math.PI * 2);
          ctx.fillStyle = isDark
            ? `rgba(235, 252, 255, ${(alpha * 0.8).toFixed(3)})`
            : `rgba(255, 255, 252, ${(alpha * 0.95).toFixed(3)})`;
          ctx.fill();
        } else {
          const glowRadius = r * (p.kind === 'ember' ? 3.4 : 2.8);
          const glow = ctx.createRadialGradient(
            p.x,
            p.y,
            0,
            p.x,
            p.y,
            glowRadius
          );

          if (isDark) {
            if (p.kind === 'ember') {
              glow.addColorStop(0, `rgba(246, 178, 96, ${alpha.toFixed(3)})`);
              glow.addColorStop(
                0.45,
                `rgba(226, 138, 66, ${(alpha * 0.35).toFixed(3)})`
              );
              glow.addColorStop(1, 'rgba(226, 138, 66, 0)');
            } else {
              glow.addColorStop(0, `rgba(168, 245, 248, ${alpha.toFixed(3)})`);
              glow.addColorStop(
                0.45,
                `rgba(92, 225, 230, ${(alpha * 0.32).toFixed(3)})`
              );
              glow.addColorStop(1, 'rgba(92, 225, 230, 0)');
            }
          } else if (p.kind === 'ember') {
            glow.addColorStop(0, `rgba(198, 98, 36, ${alpha.toFixed(3)})`);
            glow.addColorStop(
              0.45,
              `rgba(212, 134, 52, ${(alpha * 0.42).toFixed(3)})`
            );
            glow.addColorStop(1, 'rgba(212, 134, 52, 0)');
          } else {
            glow.addColorStop(0, `rgba(38, 128, 122, ${(alpha * 0.95).toFixed(3)})`);
            glow.addColorStop(
              0.45,
              `rgba(62, 148, 138, ${(alpha * 0.38).toFixed(3)})`
            );
            glow.addColorStop(1, 'rgba(62, 148, 138, 0)');
          }

          ctx.beginPath();
          ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
          ctx.fillStyle = glow;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.65, r * 0.55), 0, Math.PI * 2);
          ctx.fillStyle = isDark
            ? p.kind === 'ember'
              ? `rgba(255, 222, 168, ${alpha.toFixed(3)})`
              : `rgba(220, 252, 255, ${alpha.toFixed(3)})`
            : p.kind === 'ember'
              ? `rgba(176, 78, 24, ${Math.min(0.95, alpha * 1.1).toFixed(3)})`
              : `rgba(24, 102, 98, ${Math.min(0.95, alpha * 1.05).toFixed(3)})`;
          ctx.fill();
        }
      }
    };

    const renderFrame = (dtSec: number, nowMs: number) => {
      const isDark = themeRef.current === 'dark';
      const targetDrag = dragActiveRef.current ? 1 : 0;
      dragMix += (targetDrag - dragMix) * Math.min(1, dtSec * 6.5);

      const driftMultiplier = 1 + dragMix * 0.8;

      if (dtSec > 0) {
        elapsedSec += dtSec;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const sway =
            Math.sin(elapsedSec * p.swayFreq + p.phase) * p.swayAmp;

          p.x += (p.vx + sway) * dtSec;
          p.y -= p.vy * driftMultiplier * dtSec;

          if (p.y < -16) {
            p.y = height + 16;
            p.x = ((p.x % width) + width) % width;
          }
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      drawBeams(elapsedSec, isDark, dragMix);
      const activeWaveYs = reducedMotion ? [] : drawWaves(nowMs, isDark);
      drawParticles(elapsedSec, isDark, dragMix, activeWaveYs);
    };

    drawStaticRef.current = () => {
      if (reducedMotion) {
        renderFrame(0, performance.now());
      }
    };

    const tick = (nowMs: number) => {
      if (document.hidden || reducedMotion) {
        rafId = null;
        return;
      }

      const dtSec = Math.min((nowMs - lastTime) / 1000, 0.05);
      lastTime = nowMs;

      renderFrame(dtSec, nowMs);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (reducedMotion) {
        renderFrame(0, performance.now());
        return;
      }
      if (rafId !== null || document.hidden) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const handleResize = () => {
      resizeCanvas();
      if (reducedMotion || document.hidden) {
        renderFrame(0, performance.now());
      }
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        stopLoop();
        renderFrame(0, performance.now());
      } else {
        startLoop();
      }
    };

    resizeCanvas();
    startLoop();

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    motionQuery.addEventListener('change', handleMotionChange);

    return () => {
      stopLoop();
      drawStaticRef.current = null;
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  const isDark = theme === 'dark';

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Layer 1A: Sunlit Botanical Atelier Gradient (Light Mode) */}
      <div
        className="absolute inset-0"
        style={{
          opacity: isDark ? 0 : 1,
          transition: 'opacity 480ms var(--ui-ease-out)',
          backgroundImage: [
            'radial-gradient(ellipse 72% 52% at 24% 12%, rgba(232, 176, 86, 0.16) 0%, transparent 66%)',
            'radial-gradient(ellipse 56% 44% at 78% 20%, rgba(44, 138, 132, 0.11) 0%, transparent 66%)',
            'linear-gradient(180deg, #f7f1e3 0%, #efe5d1 44%, #e7dcc4 61.5%, #e1d4b8 62.5%, #e4d8c0 78%, #d9c9ac 100%)',
          ].join(', '),
        }}
      />

      {/* Layer 1B: Midnight Alchemist's Observatory Gradient (Dark Mode) */}
      <div
        className="absolute inset-0"
        style={{
          opacity: isDark ? 1 : 0,
          transition: 'opacity 480ms var(--ui-ease-out)',
          backgroundImage: [
            'radial-gradient(ellipse 68% 50% at 24% 14%, rgba(92, 225, 230, 0.085) 0%, transparent 66%)',
            'radial-gradient(ellipse 52% 40% at 78% 18%, rgba(224, 152, 82, 0.05) 0%, transparent 65%)',
            'linear-gradient(180deg, #0b111d 0%, #0f1928 45%, #112232 61.5%, #0c1b28 62.5%, #0a1520 78%, #070e17 100%)',
          ].join(', '),
        }}
      />

      {/* Subtle Horizon Band & Depth Seam (~62% down) */}
      <div
        className="absolute left-0 right-0"
        style={{
          top: '62%',
          height: '1px',
          background: isDark
            ? 'linear-gradient(90deg, transparent 4%, rgba(92, 225, 230, 0.22) 28%, rgba(92, 225, 230, 0.3) 50%, rgba(232, 162, 92, 0.16) 74%, transparent 96%)'
            : 'linear-gradient(90deg, transparent 4%, rgba(42, 128, 122, 0.28) 28%, rgba(182, 114, 48, 0.38) 50%, rgba(42, 128, 122, 0.26) 74%, transparent 96%)',
          transition: 'background 480ms var(--ui-ease-out)',
        }}
      />
      <div
        className="absolute left-0 right-0"
        style={{
          top: '57%',
          height: '10%',
          background: isDark
            ? 'linear-gradient(180deg, transparent 0%, rgba(18, 46, 62, 0.24) 50%, transparent 100%)'
            : 'linear-gradient(180deg, transparent 0%, rgba(182, 168, 138, 0.34) 50%, transparent 100%)',
        }}
      />

      {/* Layer 2: Twinkling Observatory Stars (Dark) & Sunlit Conservatory Glints (Light) */}
      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-x-0 top-0 w-full h-[38vh]"
        style={{
          opacity: isDark ? 0.9 : 0.62,
          transition: 'opacity 480ms var(--ui-ease-out)',
        }}
      >
        {OBSERVATORY_STARS.map((star, index) => (
          <circle
            key={index}
            cx={star.cx}
            cy={star.cy}
            r={isDark ? star.r : star.r * 1.15}
            fill={
              isDark
                ? star.tint === 'cyan'
                  ? '#9beff3'
                  : '#f4ecd8'
                : star.tint === 'cyan'
                  ? '#2b8680'
                  : '#c67834'
            }
            className="cc-twinkle"
            style={
              {
                '--cc-twinkle-dur': star.dur,
                '--cc-twinkle-delay': star.delay,
              } as CSSProperties
            }
          />
        ))}
      </svg>

      {/* Layer 3: 60fps Volumetric Light & Particle Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Layer 3.5: Whisper-Subtle Centered Alchemical Astrolabe / Graduated Brass Reticle */}
      <svg
        viewBox="0 0 800 800"
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(92vw,760px)] h-auto pointer-events-none"
        style={{
          opacity: isDark ? 0.11 : 0.1,
          color: isDark ? '#7fdce2' : '#5b4a32',
          transition: 'opacity 480ms var(--ui-ease-out), color 480ms var(--ui-ease-out)',
        }}
      >
        {/* Outer precision graduated dial ring */}
        <circle
          cx="400"
          cy="400"
          r="338"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 9"
        />
        <circle
          cx="400"
          cy="400"
          r="282"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.9"
          opacity="0.72"
        />
        <circle
          cx="400"
          cy="400"
          r="218"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.7"
          strokeDasharray="1 6"
          opacity="0.65"
        />
        {/* Cardinal brass crosshairs */}
        <line x1="400" y1="36" x2="400" y2="96" stroke="currentColor" strokeWidth="1" />
        <line x1="400" y1="704" x2="400" y2="764" stroke="currentColor" strokeWidth="1" />
        <line x1="36" y1="400" x2="96" y2="400" stroke="currentColor" strokeWidth="1" />
        <line x1="704" y1="400" x2="764" y2="400" stroke="currentColor" strokeWidth="1" />
        {/* Slowly orbiting calibration vernier ring */}
        <g className="cc-astrolabe-orbit">
          <path
            d="M 400 78 A 322 322 0 0 1 628 172"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.85"
          />
          <path
            d="M 400 722 A 322 322 0 0 1 172 628"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.85"
          />
          <circle cx="628" cy="172" r="3.5" fill="currentColor" opacity="0.9" />
          <circle cx="172" cy="628" r="3.5" fill="currentColor" opacity="0.9" />
        </g>
      </svg>

      {/* Layer 4: Distant Architectural, Apothecary & Botanical Silhouettes */}
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 w-full h-[53vh] min-h-[300px] overflow-visible"
        style={{
          opacity: isDark ? 0.22 : 0.27,
          color: isDark ? '#7fdce2' : '#3a3426',
          transition: 'opacity 480ms var(--ui-ease-out), color 480ms var(--ui-ease-out)',
        }}
      >
        {/* Distant Apothecary Shelf & Horizon Contour */}
        <path
          d="M 0 124 Q 360 118 720 122 T 1440 120 L 1440 420 L 0 420 Z"
          fill="currentColor"
          opacity="0.16"
        />
        <line
          x1="0"
          y1="122"
          x2="1440"
          y2="122"
          stroke="currentColor"
          strokeWidth="1.2"
          opacity="0.5"
        />

        {/* Distant Observatory Arch / Window Mullions (subtle framing flanks) */}
        <path
          d="M 28 122 L 28 24 Q 112 -8 196 24 L 196 122"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          opacity="0.32"
        />
        <path
          d="M 1244 122 L 1244 24 Q 1328 -8 1412 24 L 1412 122"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          opacity="0.32"
        />

        {/* Left Horizon Apothecary Cluster: Bottles, Retort & Botanical Sprig */}
        <g transform="translate(52, 0)">
          {/* Tall Stoppered Tincture Bottle */}
          <path
            d="M 38 122 L 38 74 Q 38 66 46 62 L 46 46 L 43 46 L 43 41 L 57 41 L 57 46 L 54 46 L 54 62 Q 62 66 62 74 L 62 122 Z"
            fill="currentColor"
            opacity="0.65"
          />
          <rect x="46" y="34" width="8" height="7" rx="1.5" fill="currentColor" opacity="0.5" />

          {/* Round-Bottom Flask & Retort */}
          <path
            d="M 96 122 L 106 112 A 22 22 0 1 1 130 112 L 140 122 Z"
            fill="currentColor"
            opacity="0.72"
          />
          {/* Retort Neck Curve */}
          <path
            d="M 118 76 C 122 52 146 44 186 78"
            fill="none"
            stroke="currentColor"
            strokeWidth="4.2"
            strokeLinecap="round"
            opacity="0.55"
          />
          {/* Whisper-soft Steam Curl 1 from Retort */}
          <path
            d="M 188 74 C 194 60 180 48 188 34 C 194 22 186 12 190 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="cc-steam-rise"
            style={
              {
                '--cc-steam-dur': '6.8s',
                '--cc-steam-delay': '0.4s',
              } as CSSProperties
            }
          />

          {/* Small Faceted Vial */}
          <path
            d="M 164 122 L 164 98 L 169 92 L 169 84 L 179 84 L 179 92 L 184 98 L 184 122 Z"
            fill="currentColor"
            opacity="0.58"
          />

          {/* Left Swaying Botanical Sprig */}
          <g
            className="cc-sway"
            style={
              {
                '--cc-sway-dur': '8.2s',
                '--cc-sway-delay': '0.3s',
              } as CSSProperties
            }
          >
            <path
              d="M 224 124 Q 218 78 228 32"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.78"
            />
            <path
              d="M 221 98 Q 202 88 198 76 Q 212 78 221 92 Z"
              fill="currentColor"
              opacity="0.68"
            />
            <path
              d="M 222 82 Q 242 72 246 60 Q 231 62 222 76 Z"
              fill="currentColor"
              opacity="0.68"
            />
            <path
              d="M 223 64 Q 204 52 202 40 Q 216 44 223 58 Z"
              fill="currentColor"
              opacity="0.64"
            />
            <path
              d="M 226 48 Q 242 38 245 27 Q 232 30 226 43 Z"
              fill="currentColor"
              opacity="0.6"
            />
            <circle cx="228" cy="29" r="2.6" fill="currentColor" opacity="0.7" />
          </g>
        </g>

        {/* Right Horizon Apothecary Cluster: Classic Alembic, Bottles & Botanical Sprig */}
        <g transform="translate(1060, 0)">
          {/* Right Swaying Botanical Sprig */}
          <g
            className="cc-sway"
            style={
              {
                '--cc-sway-dur': '7.4s',
                '--cc-sway-delay': '1.6s',
              } as CSSProperties
            }
          >
            <path
              d="M 48 124 Q 54 80 42 38"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              opacity="0.76"
            />
            <path
              d="M 50 96 Q 68 86 72 74 Q 58 76 50 90 Z"
              fill="currentColor"
              opacity="0.66"
            />
            <path
              d="M 49 78 Q 30 68 27 56 Q 41 58 49 72 Z"
              fill="currentColor"
              opacity="0.66"
            />
            <path
              d="M 46 58 Q 64 48 66 36 Q 52 38 46 52 Z"
              fill="currentColor"
              opacity="0.6"
            />
            <circle cx="42" cy="34" r="2.4" fill="currentColor" opacity="0.68" />
          </g>

          {/* Classic Alembic (Cucurbit + Helm + Swan-Neck Condenser + Receiver) */}
          <path
            d="M 116 122 L 122 114 A 24 24 0 1 1 162 114 L 168 122 Z"
            fill="currentColor"
            opacity="0.74"
          />
          {/* Alembic Helm */}
          <path
            d="M 129 74 Q 142 46 155 74 Z"
            fill="currentColor"
            opacity="0.66"
          />
          {/* Swan-Neck Condenser Tube */}
          <path
            d="M 149 58 C 174 36 202 58 214 92"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            opacity="0.62"
          />
          {/* Receiving Flask */}
          <path
            d="M 203 122 L 207 114 A 13 13 0 1 1 225 114 L 229 122 Z"
            fill="currentColor"
            opacity="0.68"
          />
          {/* Whisper-soft Steam Curl 2 from Alembic Helm */}
          <path
            d="M 142 48 C 136 34 150 24 143 10 C 138 0 146 -8 142 -14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            className="cc-steam-rise"
            style={
              {
                '--cc-steam-dur': '7.6s',
                '--cc-steam-delay': '2.1s',
              } as CSSProperties
            }
          />

          {/* Apothecary Bell-Jar / Decanter */}
          <path
            d="M 256 122 L 256 64 Q 256 44 274 44 Q 292 44 292 64 L 292 122 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            opacity="0.54"
          />
          <circle cx="274" cy="40" r="3.5" fill="currentColor" opacity="0.58" />
          <rect x="266" y="84" width="16" height="38" rx="3" fill="currentColor" opacity="0.45" />
        </g>

        {/* Subtle Lower Workbench Foreground Silhouette Depth */}
        <path
          d="M 0 382 Q 360 364 720 374 T 1440 368 L 1440 420 L 0 420 Z"
          fill="currentColor"
          opacity="0.18"
        />
      </svg>

      {/* Layer 5: Right-Edge Etched Calibration Ruler (Desktop) */}
      <div
        className="hidden md:flex flex-col justify-between items-end absolute right-3 lg:right-5 top-[128px] bottom-[36px] w-12"
        style={{
          opacity: isDark
            ? dragActive
              ? 0.56
              : 0.36
            : dragActive
              ? 0.66
              : 0.46,
          color: isDark ? 'var(--cc-muted)' : 'var(--cc-ink-secondary)',
          transition: 'opacity 240ms var(--ui-ease-out)',
        }}
      >
        <div
          className="absolute right-0 top-1 bottom-1 w-px"
          style={{
            backgroundColor: 'currentColor',
            opacity: 0.45,
          }}
        />
        {RULER_TICKS.map((tick) => {
          const isMajor = tick.label !== null;
          return (
            <div
              key={tick.pos}
              className="relative flex items-center justify-end w-full"
            >
              {isMajor && (
                <span className="font-mono-num text-[10px] leading-none tracking-wider mr-2.5">
                  {tick.label}
                </span>
              )}
              <span
                className="block h-px"
                style={{
                  width: isMajor ? '10px' : '5px',
                  backgroundColor: 'currentColor',
                  opacity: isMajor ? 0.78 : 0.46,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
