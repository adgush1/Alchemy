let sharedCtx: AudioContext | null = null;
let lastTickMs = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;

  if (!sharedCtx) {
    try {
      sharedCtx = new Ctor();
    } catch {
      return null;
    }
  }

  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }

  return sharedCtx;
}

function scheduleTone(
  ctx: AudioContext,
  options: {
    freq: number;
    endFreq?: number;
    type: OscillatorType;
    gain: number;
    startOffset: number;
    duration: number;
  },
): void {
  const start = ctx.currentTime + options.startOffset;
  const end = start + options.duration;

  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = options.type;
  osc.frequency.setValueAtTime(options.freq, start);
  if (options.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, options.endFreq),
      end,
    );
  }

  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(options.gain, start + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(amp);
  amp.connect(ctx.destination);

  osc.start(start);
  osc.stop(end + 0.01);
}

/**
 * Crisp subtle borosilicate glass detent tick (~1100Hz, 25ms, very low gain).
 */
export function playTickSound(muted: boolean): void {
  if (muted) return;
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (now - lastTickMs < 18) return;
  lastTickMs = now;

  const ctx = getAudioContext();
  if (!ctx) return;

  scheduleTone(ctx, {
    freq: 1120,
    endFreq: 980,
    type: 'sine',
    gain: 0.035,
    startOffset: 0,
    duration: 0.025,
  });
  scheduleTone(ctx, {
    freq: 1680,
    type: 'triangle',
    gain: 0.01,
    startOffset: 0,
    duration: 0.018,
  });
}

/**
 * Subtle brass/glass click on layer lock or unlock.
 */
export function playLockSound(locked: boolean, muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const baseFreq = locked ? 660 : 480;
  scheduleTone(ctx, {
    freq: baseFreq,
    endFreq: locked ? 740 : 420,
    type: 'triangle',
    gain: 0.04,
    startOffset: 0,
    duration: 0.04,
  });
  scheduleTone(ctx, {
    freq: baseFreq * 2,
    type: 'sine',
    gain: 0.015,
    startOffset: 0,
    duration: 0.03,
  });
}

/**
 * Resonant warm glass harmonic arpeggio upon Pour & Reveal.
 */
export function playPourRevealSound(score: number, muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (score >= 85) {
    // Bright major triad with octave shimmer
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      scheduleTone(ctx, {
        freq,
        type: 'sine',
        gain: 0.042,
        startOffset: i * 0.06,
        duration: 0.36,
      });
      scheduleTone(ctx, {
        freq: freq * 2,
        type: 'sine',
        gain: 0.008,
        startOffset: i * 0.06,
        duration: 0.22,
      });
    });
    return;
  }

  if (score >= 55) {
    // Gentler suspended chord
    const notes = [440.0, 587.33, 659.25];
    notes.forEach((freq, i) => {
      scheduleTone(ctx, {
        freq,
        type: 'sine',
        gain: 0.036,
        startOffset: i * 0.075,
        duration: 0.32,
      });
    });
    return;
  }

  // Muted low glass thud
  scheduleTone(ctx, {
    freq: 196,
    endFreq: 128,
    type: 'triangle',
    gain: 0.045,
    startOffset: 0,
    duration: 0.16,
  });
  scheduleTone(ctx, {
    freq: 293.66,
    endFreq: 220,
    type: 'sine',
    gain: 0.02,
    startOffset: 0.02,
    duration: 0.14,
  });
}

/**
 * Celebratory subtle chime chord at end of a 5-round edition.
 */
export function playCompleteChord(totalScore: number, muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes =
    totalScore >= 375
      ? [523.25, 659.25, 783.99, 987.77, 1046.5]
      : [440.0, 523.25, 659.25, 783.99];

  notes.forEach((freq, i) => {
    scheduleTone(ctx, {
      freq,
      type: 'sine',
      gain: 0.038,
      startOffset: i * 0.07,
      duration: 0.52,
    });
    scheduleTone(ctx, {
      freq: freq * 1.5,
      type: 'sine',
      gain: 0.007,
      startOffset: i * 0.07,
      duration: 0.3,
    });
  });
}
