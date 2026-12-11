import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  __resetAudioForTests,
  initAudioUnlock,
  playButtonClick,
  playCaliperGrab,
  playCompleteChord,
  playLockSound,
  playModalSound,
  playPourRevealSound,
  playSuccessPing,
  playTabSelect,
  playTickSound,
  playToggleSound,
  setAudioMuted,
  unlockAudio,
} from '../lib/audio';

interface MockAudioParam {
  value: number;
  setValueAtTime: ReturnType<typeof vi.fn>;
  linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
}

function createMockAudioParam(initial = 0): MockAudioParam {
  return {
    value: initial,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  };
}

interface MockCtxRecord {
  ctx: {
    state: AudioContextState;
    currentTime: number;
    sampleRate: number;
    destination: Record<string, never>;
    resume: ReturnType<typeof vi.fn>;
    createGain: ReturnType<typeof vi.fn>;
    createOscillator: ReturnType<typeof vi.fn>;
    createBiquadFilter: ReturnType<typeof vi.fn>;
    createBuffer: ReturnType<typeof vi.fn>;
    createBufferSource: ReturnType<typeof vi.fn>;
  };
  gains: Array<{ gain: MockAudioParam; connect: ReturnType<typeof vi.fn> }>;
  oscillators: Array<{
    type: OscillatorType;
    frequency: MockAudioParam;
    connect: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  }>;
  sources: Array<{
    buffer: unknown;
    connect: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  }>;
  filters: Array<{
    type: BiquadFilterType;
    frequency: MockAudioParam;
    connect: ReturnType<typeof vi.fn>;
  }>;
}

function createMockAudioContext(
  initialState: AudioContextState = 'running',
): MockCtxRecord {
  const gains: MockCtxRecord['gains'] = [];
  const oscillators: MockCtxRecord['oscillators'] = [];
  const sources: MockCtxRecord['sources'] = [];
  const filters: MockCtxRecord['filters'] = [];

  const ctx: MockCtxRecord['ctx'] = {
    state: initialState,
    currentTime: 10,
    sampleRate: 44100,
    destination: {},
    resume: vi.fn(async () => {
      ctx.state = 'running';
    }),
    createGain: vi.fn(() => {
      const node = {
        gain: createMockAudioParam(1),
        connect: vi.fn(),
      };
      gains.push(node);
      return node;
    }),
    createOscillator: vi.fn(() => {
      const node = {
        type: 'sine' as OscillatorType,
        frequency: createMockAudioParam(440),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      oscillators.push(node);
      return node;
    }),
    createBiquadFilter: vi.fn(() => {
      const node = {
        type: 'lowpass' as BiquadFilterType,
        frequency: createMockAudioParam(1000),
        connect: vi.fn(),
      };
      filters.push(node);
      return node;
    }),
    createBuffer: vi.fn((channels: number, length: number, sampleRate: number) => {
      const channelData = new Float32Array(length);
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        getChannelData: () => channelData,
      };
    }),
    createBufferSource: vi.fn(() => {
      const node = {
        buffer: null,
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      sources.push(node);
      return node;
    }),
  };

  return { ctx, gains, oscillators, sources, filters };
}

describe('audio module', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    __resetAudioForTests();
  });

  afterEach(() => {
    __resetAudioForTests();
    if (originalWindow === undefined) {
      Reflect.deleteProperty(globalThis, 'window');
    } else {
      Object.defineProperty(globalThis, 'window', {
        value: originalWindow,
        configurable: true,
      });
    }
    vi.restoreAllMocks();
  });

  it('is SSR-safe when window and AudioContext are unavailable', () => {
    Reflect.deleteProperty(globalThis, 'window');

    const cleanup = initAudioUnlock();
    expect(() => {
      unlockAudio();
      setAudioMuted(true);
      setAudioMuted(false);
      playButtonClick(false, 'primary');
      playButtonClick(false, 'secondary');
      playButtonClick(false, 'soft');
      playTabSelect(false, 2);
      playToggleSound(true, false);
      playModalSound(true, false);
      playSuccessPing(false);
      playCaliperGrab(true, false);
      playTickSound(false, 50);
      playLockSound(true, false);
      playPourRevealSound(92, false);
      playCompleteChord(420, false);
      cleanup();
    }).not.toThrow();
  });

  it('synthesizes Web Audio nodes for every unmuted sound effect', () => {
    const mock = createMockAudioContext('running');
    Object.defineProperty(globalThis, 'window', {
      value: {
        AudioContext: vi.fn(() => mock.ctx),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });

    const invokeCases: Array<[string, () => void]> = [
      ['playButtonClick primary', () => playButtonClick(false, 'primary')],
      ['playButtonClick secondary', () => playButtonClick(false, 'secondary')],
      ['playButtonClick soft', () => playButtonClick(false, 'soft')],
      ['playTabSelect', () => playTabSelect(false, 3)],
      ['playToggleSound true', () => playToggleSound(true, false)],
      ['playToggleSound false', () => playToggleSound(false, false)],
      ['playModalSound open', () => playModalSound(true, false)],
      ['playModalSound close', () => playModalSound(false, false)],
      ['playSuccessPing', () => playSuccessPing(false)],
      ['playCaliperGrab true', () => playCaliperGrab(true, false)],
      ['playCaliperGrab false', () => playCaliperGrab(false, false)],
      ['playLockSound true', () => playLockSound(true, false)],
      ['playLockSound false', () => playLockSound(false, false)],
      ['playPourRevealSound >=90', () => playPourRevealSound(95, false)],
      ['playPourRevealSound >=75', () => playPourRevealSound(80, false)],
      ['playPourRevealSound >=55', () => playPourRevealSound(60, false)],
      ['playPourRevealSound <55', () => playPourRevealSound(30, false)],
      ['playCompleteChord high', () => playCompleteChord(400, false)],
      ['playCompleteChord low', () => playCompleteChord(280, false)],
    ];

    let prevOscCount = 0;
    for (const [label, fn] of invokeCases) {
      fn();
      expect(mock.oscillators.length, label).toBeGreaterThan(prevOscCount);
      prevOscCount = mock.oscillators.length;
    }

    // Master gain node is first gain created and set to MASTER_GAIN (0.72)
    expect(mock.gains[0]?.gain.value).toBeCloseTo(0.72, 5);
    // Noise buffer created once and reused across multiple noise bursts
    expect(mock.ctx.createBuffer).toHaveBeenCalledTimes(1);
    expect(mock.sources.length).toBeGreaterThan(0);
  });

  it('creates zero audio nodes when muted is true and silences master gain on setAudioMuted', () => {
    const mock = createMockAudioContext('running');
    Object.defineProperty(globalThis, 'window', {
      value: {
        AudioContext: vi.fn(() => mock.ctx),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });

    playButtonClick(true, 'primary');
    playTabSelect(true, 1);
    playToggleSound(true, true);
    playModalSound(true, true);
    playSuccessPing(true);
    playCaliperGrab(true, true);
    playTickSound(true, 50);
    playLockSound(true, true);
    playPourRevealSound(90, true);
    playCompleteChord(450, true);

    expect(mock.oscillators).toHaveLength(0);
    expect(mock.sources).toHaveLength(0);

    // Trigger context creation once unmuted, then mute globally
    playButtonClick(false, 'soft');
    expect(mock.gains[0]?.gain.value).toBeCloseTo(0.72, 5);

    setAudioMuted(true);
    expect(mock.gains[0]?.gain.value).toBe(0);

    setAudioMuted(false);
    expect(mock.gains[0]?.gain.value).toBeCloseTo(0.72, 5);
  });

  it('resumes a suspended AudioContext before rendering audio and unlocks via listeners', async () => {
    const mock = createMockAudioContext('suspended');
    const listeners = new Map<string, EventListener>();

    Object.defineProperty(globalThis, 'window', {
      value: {
        AudioContext: vi.fn(() => mock.ctx),
        addEventListener: vi.fn((type: string, fn: EventListener) => {
          listeners.set(type, fn);
        }),
        removeEventListener: vi.fn((type: string) => {
          listeners.delete(type);
        }),
      },
      configurable: true,
    });

    const cleanup = initAudioUnlock();
    expect(listeners.has('pointerdown')).toBe(true);
    expect(listeners.has('keydown')).toBe(true);

    // Invoke sound while suspended -> calls resume() and renders once resolved
    playButtonClick(false, 'secondary');
    expect(mock.ctx.resume).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(mock.oscillators.length).toBeGreaterThan(0);

    // Reset to suspended and test pointerdown unlock
    mock.ctx.state = 'suspended';
    listeners.get('pointerdown')?.({} as Event);
    expect(mock.ctx.resume).toHaveBeenCalledTimes(2);

    cleanup();
    expect(listeners.size).toBe(0);
  });

  it('throttles playTickSound and maps vertical pct to pitch + graduation accent', () => {
    const mock = createMockAudioContext('running');
    Object.defineProperty(globalThis, 'window', {
      value: {
        AudioContext: vi.fn(() => mock.ctx),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });

    let fakeNow = 100;
    vi.spyOn(performance, 'now').mockImplementation(() => fakeNow);

    // pct=0 -> baseFreq 1340, plus 25% graduation overtone (2 oscillators)
    playTickSound(false, 0);
    expect(mock.oscillators).toHaveLength(2);
    expect(mock.oscillators[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(
      1340,
      10,
    );

    // Within 22ms throttle -> ignored
    fakeNow = 110;
    playTickSound(false, 50);
    expect(mock.oscillators).toHaveLength(2);

    // After throttle at pct=60 (non-multiple of 25) -> 1 oscillator at lower pitch
    fakeNow = 130;
    playTickSound(false, 60);
    expect(mock.oscillators).toHaveLength(3);
    const expectedFreq = 1340 - 0.6 * 440;
    expect(mock.oscillators[2]?.frequency.setValueAtTime).toHaveBeenCalledWith(
      expectedFreq,
      10,
    );
  });
});
