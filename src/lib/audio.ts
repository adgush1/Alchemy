const MASTER_GAIN = 0.72;
const TICK_THROTTLE_MS = 22;

let sharedCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let globalMuted = false;
let lastTickMs = 0;
let noiseBufferCache: AudioBuffer | null = null;

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;

  if (!sharedCtx || sharedCtx.state === 'closed') {
    try {
      const ctx = new Ctor();
      const gain = ctx.createGain();
      gain.gain.value = globalMuted ? 0 : MASTER_GAIN;
      gain.connect(ctx.destination);
      sharedCtx = ctx;
      masterGain = gain;
      noiseBufferCache = null;
    } catch {
      sharedCtx = null;
      masterGain = null;
      noiseBufferCache = null;
      return null;
    }
  }

  return sharedCtx;
}

/**
 * Updates the global mute state and immediately silences or restores master gain.
 */
export function setAudioMuted(muted: boolean): void {
  globalMuted = muted;
  if (masterGain) {
    masterGain.gain.value = muted ? 0 : MASTER_GAIN;
  }
}

/**
 * Unlocks the shared AudioContext on user gesture when unmuted.
 */
export function unlockAudio(): void {
  if (globalMuted) return;
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

/**
 * Attaches capture-phase window listeners to unlock Web Audio on first user gesture.
 * Returns a cleanup function suitable for useEffect.
 */
export function initAudioUnlock(): () => void {
  if (typeof window === 'undefined') return () => {};

  const onGesture = () => {
    unlockAudio();
  };

  window.addEventListener('pointerdown', onGesture, {
    capture: true,
    passive: true,
  });
  window.addEventListener('keydown', onGesture, {
    capture: true,
    passive: true,
  });

  return () => {
    window.removeEventListener('pointerdown', onGesture, { capture: true });
    window.removeEventListener('keydown', onGesture, { capture: true });
  };
}

function withAudio(
  muted: boolean,
  render: (ctx: AudioContext, dest: AudioNode) => void,
): void {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx || !masterGain) return;

  masterGain.gain.value = MASTER_GAIN;

  if (ctx.state === 'running') {
    render(ctx, masterGain);
    return;
  }

  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        if (
          !globalMuted &&
          sharedCtx === ctx &&
          ctx.state === 'running' &&
          masterGain
        ) {
          render(ctx, masterGain);
        }
      })
      .catch(() => {});
  }
}

/**
 * Resets module-level audio singletons for isolated unit tests.
 */
export function __resetAudioForTests(): void {
  sharedCtx = null;
  masterGain = null;
  noiseBufferCache = null;
  globalMuted = false;
  lastTickMs = 0;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBufferCache = buffer;
  return buffer;
}

interface ToneOptions {
  type: OscillatorType;
  f0: number;
  f1?: number;
  dur: number;
  attack?: number;
  peak: number;
  lp?: number;
  delay?: number;
}

function playTone(
  ctx: AudioContext,
  dest: AudioNode,
  options: ToneOptions,
): void {
  const attack = options.attack ?? 0.004;
  const delay = options.delay ?? 0;
  const start = ctx.currentTime + delay;
  const end = start + attack + options.dur;

  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = options.type;
  osc.frequency.setValueAtTime(options.f0, start);
  if (options.f1 !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, options.f1),
      start + Math.max(0.01, options.dur),
    );
  }

  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(options.peak, start + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, end);

  let tail: AudioNode = osc;
  if (options.lp !== undefined) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(options.lp, start);
    tail.connect(filter);
    tail = filter;
  }

  tail.connect(amp);
  amp.connect(dest);

  osc.start(start);
  osc.stop(end + 0.02);
}

interface NoiseOptions {
  dur: number;
  peak: number;
  attack?: number;
  lp?: number;
  hp?: number;
  sweepTo?: number;
  delay?: number;
}

function playNoise(
  ctx: AudioContext,
  dest: AudioNode,
  options: NoiseOptions,
): void {
  const attack = options.attack ?? 0.002;
  const delay = options.delay ?? 0;
  const start = ctx.currentTime + delay;
  const end = start + attack + options.dur;

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  let tail: AudioNode = src;

  const lpFreq = options.lp ?? 2400;
  const lpFilter = ctx.createBiquadFilter();
  lpFilter.type = 'lowpass';
  lpFilter.frequency.setValueAtTime(lpFreq, start);
  if (options.sweepTo !== undefined) {
    lpFilter.frequency.exponentialRampToValueAtTime(
      Math.max(60, options.sweepTo),
      end,
    );
  }
  tail.connect(lpFilter);
  tail = lpFilter;

  if (options.hp !== undefined) {
    const hpFilter = ctx.createBiquadFilter();
    hpFilter.type = 'highpass';
    hpFilter.frequency.setValueAtTime(options.hp, start);
    tail.connect(hpFilter);
    tail = hpFilter;
  }

  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(options.peak, start + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, end);

  tail.connect(amp);
  amp.connect(dest);

  src.start(start);
  src.stop(end + 0.02);
}

/**
 * Tactile Krillion-style glass/bubble click for primary, secondary, and soft UI buttons.
 */
export function playButtonClick(
  muted: boolean,
  variant: 'primary' | 'secondary' | 'soft' = 'secondary',
): void {
  withAudio(muted, (ctx, dest) => {
    if (variant === 'primary') {
      playNoise(ctx, dest, {
        dur: 0.014,
        lp: 2800,
        hp: 700,
        peak: 0.11,
      });
      playTone(ctx, dest, {
        type: 'triangle',
        f0: 380,
        f1: 590,
        dur: 0.055,
        lp: 2400,
        peak: 0.19,
      });
      playTone(ctx, dest, {
        type: 'sine',
        f0: 760,
        f1: 980,
        dur: 0.045,
        peak: 0.08,
        delay: 0.008,
      });
      return;
    }

    if (variant === 'soft') {
      playNoise(ctx, dest, {
        dur: 0.009,
        lp: 2000,
        hp: 800,
        peak: 0.06,
      });
      playTone(ctx, dest, {
        type: 'sine',
        f0: 440,
        f1: 520,
        dur: 0.04,
        lp: 2000,
        peak: 0.13,
      });
      return;
    }

    playNoise(ctx, dest, {
      dur: 0.011,
      lp: 2600,
      hp: 900,
      peak: 0.09,
    });
    playTone(ctx, dest, {
      type: 'sine',
      f0: 500,
      f1: 690,
      dur: 0.045,
      lp: 2600,
      peak: 0.17,
    });
    playTone(ctx, dest, {
      type: 'sine',
      f0: 1020,
      dur: 0.03,
      peak: 0.055,
    });
  });
}

/**
 * Crisp ceramic/glass pip for mode switchers, category pills, and round nodes.
 */
export function playTabSelect(muted: boolean, pitchStep = 0): void {
  withAudio(muted, (ctx, dest) => {
    const mult = 1 + Math.min(Math.max(pitchStep, 0), 6) * 0.055;
    playNoise(ctx, dest, {
      dur: 0.01,
      lp: 3000,
      hp: 1100,
      peak: 0.08,
    });
    playTone(ctx, dest, {
      type: 'sine',
      f0: 620 * mult,
      f1: 790 * mult,
      dur: 0.04,
      lp: 2800,
      peak: 0.16,
    });
  });
}

/**
 * Distinct two-state tactile switch chime for theme and mute toggles.
 */
export function playToggleSound(active: boolean, muted: boolean): void {
  withAudio(muted, (ctx, dest) => {
    playNoise(ctx, dest, {
      dur: 0.01,
      lp: 2500,
      hp: 900,
      peak: 0.075,
    });

    if (active) {
      playTone(ctx, dest, {
        type: 'sine',
        f0: 520,
        f1: 640,
        dur: 0.038,
        lp: 2800,
        peak: 0.15,
      });
      playTone(ctx, dest, {
        type: 'sine',
        f0: 780,
        f1: 880,
        dur: 0.055,
        lp: 3000,
        peak: 0.14,
        delay: 0.032,
      });
      return;
    }

    playTone(ctx, dest, {
      type: 'sine',
      f0: 620,
      f1: 480,
      dur: 0.04,
      lp: 2200,
      peak: 0.15,
    });
    playTone(ctx, dest, {
      type: 'sine',
      f0: 420,
      f1: 340,
      dur: 0.055,
      lp: 1800,
      peak: 0.13,
      delay: 0.032,
    });
  });
}

/**
 * Airy glass lift on modal/drawer open and soft settle on close.
 */
export function playModalSound(open: boolean, muted: boolean): void {
  withAudio(muted, (ctx, dest) => {
    if (open) {
      playNoise(ctx, dest, {
        dur: 0.035,
        lp: 1800,
        hp: 500,
        peak: 0.05,
      });
      playTone(ctx, dest, {
        type: 'triangle',
        f0: 360,
        f1: 580,
        dur: 0.075,
        lp: 2000,
        peak: 0.15,
      });
      playTone(ctx, dest, {
        type: 'sine',
        f0: 740,
        dur: 0.06,
        peak: 0.06,
        delay: 0.025,
      });
      return;
    }

    playNoise(ctx, dest, {
      dur: 0.01,
      lp: 1800,
      peak: 0.05,
    });
    playTone(ctx, dest, {
      type: 'sine',
      f0: 460,
      f1: 300,
      dur: 0.058,
      lp: 1600,
      peak: 0.13,
    });
  });
}

/**
 * Pleasant two-note confirmation shimmer for copy and export actions.
 */
export function playSuccessPing(muted: boolean): void {
  withAudio(muted, (ctx, dest) => {
    playTone(ctx, dest, {
      type: 'sine',
      f0: 659.25,
      dur: 0.12,
      lp: 3200,
      peak: 0.15,
    });
    playTone(ctx, dest, {
      type: 'triangle',
      f0: 987.77,
      dur: 0.22,
      lp: 3400,
      peak: 0.15,
      delay: 0.065,
    });
  });
}

/**
 * Crisp brass caliper catch on grab and soft meniscus settle on release.
 */
export function playCaliperGrab(grabbed: boolean, muted: boolean): void {
  withAudio(muted, (ctx, dest) => {
    if (grabbed) {
      playNoise(ctx, dest, {
        dur: 0.01,
        lp: 2800,
        hp: 1000,
        peak: 0.09,
      });
      playTone(ctx, dest, {
        type: 'triangle',
        f0: 450,
        f1: 580,
        dur: 0.032,
        lp: 2200,
        peak: 0.14,
      });
      return;
    }

    playTone(ctx, dest, {
      type: 'sine',
      f0: 410,
      f1: 295,
      dur: 0.048,
      lp: 1600,
      peak: 0.12,
    });
  });
}

/**
 * Crisp subtle borosilicate glass detent tick with optional vertical percentage pitch mapping.
 */
export function playTickSound(muted: boolean, pct?: number): void {
  if (muted) return;
  const now =
    typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (now - lastTickMs < TICK_THROTTLE_MS) return;
  lastTickMs = now;

  withAudio(muted, (ctx, dest) => {
    const clampedPct =
      pct !== undefined ? Math.min(100, Math.max(0, pct)) : undefined;
    const baseFreq =
      clampedPct !== undefined ? 1340 - (clampedPct / 100) * 440 : 1120;

    playNoise(ctx, dest, {
      dur: 0.007,
      lp: 3200,
      hp: 1400,
      peak: 0.055,
    });
    playTone(ctx, dest, {
      type: 'sine',
      f0: baseFreq,
      f1: baseFreq * 0.88,
      dur: 0.024,
      lp: 3200,
      peak: 0.11,
    });

    if (clampedPct !== undefined && clampedPct % 25 === 0) {
      playTone(ctx, dest, {
        type: 'triangle',
        f0: baseFreq * 1.5,
        dur: 0.02,
        lp: 3600,
        peak: 0.045,
      });
    }
  });
}

/**
 * Tactile brass/glass latch click on layer lock or unlock.
 */
export function playLockSound(locked: boolean, muted: boolean): void {
  withAudio(muted, (ctx, dest) => {
    playNoise(ctx, dest, {
      dur: 0.012,
      lp: 2800,
      hp: 900,
      peak: 0.11,
    });
    playTone(ctx, dest, {
      type: 'triangle',
      f0: locked ? 540 : 620,
      f1: locked ? 820 : 430,
      dur: 0.045,
      lp: 2400,
      peak: 0.18,
    });
    playTone(ctx, dest, {
      type: 'sine',
      f0: locked ? 1080 : 640,
      dur: 0.036,
      peak: 0.09,
      delay: 0.022,
    });
  });
}

/**
 * Liquid pour transient followed by score-tiered glass harmonic reveal.
 */
export function playPourRevealSound(score: number, muted: boolean): void {
  withAudio(muted, (ctx, dest) => {
    // Immediate liquid pour transient
    playNoise(ctx, dest, {
      dur: 0.14,
      lp: 1700,
      sweepTo: 520,
      hp: 280,
      peak: 0.14,
    });
    playTone(ctx, dest, {
      type: 'sine',
      f0: 420,
      f1: 640,
      dur: 0.04,
      peak: 0.09,
      delay: 0.02,
    });
    playTone(ctx, dest, {
      type: 'sine',
      f0: 560,
      f1: 820,
      dur: 0.04,
      peak: 0.09,
      delay: 0.055,
    });

    const revealDelay = 0.08;

    if (score >= 90) {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((freq, i) => {
        playTone(ctx, dest, {
          type: 'sine',
          f0: freq,
          dur: 0.36,
          lp: 3400,
          peak: 0.17,
          delay: revealDelay + i * 0.055,
        });
        playTone(ctx, dest, {
          type: 'sine',
          f0: freq * 2,
          dur: 0.22,
          peak: 0.04,
          delay: revealDelay + i * 0.055,
        });
      });
      return;
    }

    if (score >= 75) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        playTone(ctx, dest, {
          type: 'sine',
          f0: freq,
          dur: 0.34,
          lp: 3200,
          peak: 0.16,
          delay: revealDelay + i * 0.06,
        });
      });
      return;
    }

    if (score >= 55) {
      const notes = [440.0, 587.33, 659.25];
      notes.forEach((freq, i) => {
        playTone(ctx, dest, {
          type: 'sine',
          f0: freq,
          dur: 0.3,
          lp: 2800,
          peak: 0.15,
          delay: revealDelay + i * 0.07,
        });
      });
      return;
    }

    // Resonant soft low glass thud
    playTone(ctx, dest, {
      type: 'triangle',
      f0: 215,
      f1: 138,
      dur: 0.18,
      lp: 900,
      peak: 0.19,
      delay: revealDelay,
    });
    playTone(ctx, dest, {
      type: 'sine',
      f0: 293.66,
      f1: 220,
      dur: 0.14,
      peak: 0.08,
      delay: revealDelay + 0.03,
    });
  });
}

/**
 * Celebratory subtle chime chord at end of a 5-round edition, blooming after final pour.
 */
export function playCompleteChord(totalScore: number, muted: boolean): void {
  withAudio(muted, (ctx, dest) => {
    const baseDelay = 0.38;
    const isHigh = totalScore >= 375;
    const notes = isHigh
      ? [523.25, 659.25, 783.99, 987.77, 1046.5]
      : [440.0, 523.25, 659.25, 783.99];
    const peak = isHigh ? 0.15 : 0.14;
    const dur = isHigh ? 0.52 : 0.46;

    notes.forEach((freq, i) => {
      playTone(ctx, dest, {
        type: 'sine',
        f0: freq,
        dur,
        lp: 3200,
        peak,
        delay: baseDelay + i * 0.07,
      });
      if (isHigh) {
        playTone(ctx, dest, {
          type: 'sine',
          f0: freq * 1.5,
          dur: 0.3,
          lp: 3600,
          peak: 0.035,
          delay: baseDelay + i * 0.07,
        });
      }
    });
  });
}
