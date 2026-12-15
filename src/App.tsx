import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronsUpDown,
  FileText,
  FlaskConical,
  RotateCcw,
  Shuffle,
  X,
} from 'lucide-react';
import {
  CATEGORY_META,
  getDailyEdition,
  getEditionByNumber,
  getLocalDateKey,
  getMsUntilNextDaily,
  getPracticePuzzles,
  ROUNDS_PER_EDITION,
} from './data/puzzles';
import {
  calculatePurityScore,
  createInitialGuess,
  getScoreTone,
} from './lib/scoring';
import {
  loadArchiveProgress,
  loadDailyProgress,
  loadMuted,
  loadOnboardingDone,
  loadStats,
  loadTheme,
  recordEditionCompletion,
  saveArchiveProgress,
  saveDailyProgress,
  saveMuted,
  saveOnboardingDone,
  saveTheme,
} from './lib/storage';
import {
  initAudioUnlock,
  playButtonClick,
  playCompleteChord,
  playLockSound,
  playModalSound,
  playPourRevealSound,
  playTabSelect,
  playToggleSound,
  setAudioMuted,
} from './lib/audio';
import { AmbientLabScene } from './components/AmbientLabScene';
import { ConcoctVessel } from './components/ConcoctVessel';
import { Header } from './components/Header';
import { HomePage } from './components/HomePage';
import { ProgressRail } from './components/ProgressRail';
import { RevealCard } from './components/RevealCard';
import { SpecimenIllustration } from './components/SpecimenIllustration';
import { SummaryModal } from './components/SummaryModal';
import { ArchiveDrawer } from './components/ArchiveDrawer';
import { AuthModal } from './components/AuthModal';
import { FriendsModal } from './components/FriendsModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { StatsModal } from './components/StatsModal';
import {
  acceptInviteLink,
  fetchAuthState,
  fetchFriends,
  lookupInvite,
  submitDailyScore,
} from './lib/api';
import type { AuthUser, InviterPreview } from './types/account';
import type {
  DailyProgress,
  GameMode,
  PlayerStats,
  Puzzle,
  PuzzleCategory,
  RoundResult,
  ThemeMode,
} from './types/game';

const PRACTICE_CATEGORY_ORDER: Array<PuzzleCategory | 'all'> = [
  'all',
  'food',
  'materials',
  'earth',
  'money',
  'life',
];

function sumResultsScore(results: Record<number, RoundResult>): number {
  return Object.values(results).reduce((acc, item) => acc + item.score, 0);
}

function buildShuffledIndices(length: number, avoidFirst?: number): number[] {
  const arr = Array.from({ length }, (_, idx) => idx);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (length > 1 && avoidFirst !== undefined && arr[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(Math.random() * (length - 1));
    [arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
  }
  return arr;
}

const TONE_PILL_STYLE = {
  master: {
    fg: 'var(--cc-success)',
    bg: 'var(--cc-success-bg)',
    label: 'Master Pour',
  },
  close: {
    fg: 'var(--cc-primary)',
    bg: 'color-mix(in oklch, var(--cc-primary) 13%, transparent)',
    label: 'Sharp Eye',
  },
  warm: {
    fg: 'var(--cc-warn)',
    bg: 'var(--cc-warn-bg)',
    label: 'Close Mix',
  },
  off: {
    fg: 'var(--cc-danger)',
    bg: 'var(--cc-danger-bg)',
    label: 'Off Balance',
  },
} as const;

export function App() {
  const [todayDateKey, setTodayDateKey] = useState<string>(() => getLocalDateKey());
  const daily = useMemo(() => getDailyEdition(todayDateKey), [todayDateKey]);
  const lastDailyDateKeyRef = useRef<string>(daily.dateKey);

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [muted, setMuted] = useState<boolean>(() => loadMuted());
  const [screen, setScreen] = useState<'home' | 'play'>('home');
  const [mode, setMode] = useState<GameMode>('daily');
  const [stats, setStats] = useState<PlayerStats>(() => loadStats());

  const [dailyProgress, setDailyProgress] = useState<DailyProgress>(() =>
    loadDailyProgress(daily.dateKey, daily.editionNumber, daily.puzzles)
  );

  const [archiveEditionNumber, setArchiveEditionNumber] = useState<number>(1);
  const archivePuzzles = useMemo(
    () => getEditionByNumber(archiveEditionNumber),
    [archiveEditionNumber]
  );
  const [archiveProgress, setArchiveProgress] = useState<DailyProgress>(() => {
    const initialPuzzles = getEditionByNumber(1);
    return loadArchiveProgress(1, initialPuzzles);
  });

  // Practice mode state (non-repeating shuffled deck + session average)
  const [practiceCategory, setPracticeCategory] = useState<PuzzleCategory | 'all'>('all');
  const practicePool = useMemo(
    () => getPracticePuzzles(practiceCategory),
    [practiceCategory]
  );
  const practiceDeckRef = useRef<number[]>(buildShuffledIndices(practicePool.length));
  const practiceCursorRef = useRef<number>(0);
  const [practiceIndex, setPracticeIndex] = useState<number>(
    () => practiceDeckRef.current[0] ?? 0
  );
  const practicePuzzle = practicePool[practiceIndex] ?? practicePool[0];
  const [practiceGuess, setPracticeGuess] = useState<number[]>(() =>
    createInitialGuess(practicePuzzle?.ingredients.length ?? 3)
  );
  const [practiceLocked, setPracticeLocked] = useState<boolean[]>(() =>
    (practicePuzzle?.ingredients ?? []).map(() => false)
  );
  const [practiceResult, setPracticeResult] = useState<RoundResult | null>(null);
  const [practiceCount, setPracticeCount] = useState<number>(1);
  const [practiceSessionTotal, setPracticeSessionTotal] = useState<number>(0);
  const [practiceSessionDone, setPracticeSessionDone] = useState<number>(0);

  // UI & Modal state
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [activeDivider, setActiveDivider] = useState<number | null>(null);
  const [revealPulse, setRevealPulse] = useState<number>(0);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const [onboardingDone, setOnboardingDone] = useState<boolean>(
    () =>
      loadOnboardingDone() ||
      stats.editionsCompleted > 0 ||
      Object.keys(dailyProgress.results).length > 0,
  );
  const [hasAdjustedFirstMix, setHasAdjustedFirstMix] = useState<boolean>(false);
  const [armedDefaultPour, setArmedDefaultPour] = useState<boolean>(false);
  const [coachNudgePulse, setCoachNudgePulse] = useState<number>(0);
  const [announcement, setAnnouncement] = useState<string>('');

  const [summaryOpen, setSummaryOpen] = useState<boolean>(false);
  const [archiveOpen, setArchiveOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState<boolean>(false);
  const [statsOpen, setStatsOpen] = useState<boolean>(false);

  // Account & Friends state
  const [authConfigured, setAuthConfigured] = useState<boolean>(true);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [incomingRequestCount, setIncomingRequestCount] = useState<number>(0);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [friendsModalOpen, setFriendsModalOpen] = useState<boolean>(false);
  const [friendsInitialTab, setFriendsInitialTab] = useState<'board' | 'friends' | 'account'>('board');
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(null);
  const [pendingInviter, setPendingInviter] = useState<InviterPreview | null>(null);
  const syncedScoreKeyRef = useRef<string | null>(null);

  const announce = useCallback((message: string) => {
    setAnnouncement('');
    window.requestAnimationFrame(() => {
      setAnnouncement(message);
    });
  }, []);

  // Load auth state & handle ?invite=<code> links on initial mount
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const rawInvite = params.get('invite')?.trim() || null;
    const inviteCode = rawInvite && /^[A-Za-z0-9_-]{8,32}$/.test(rawInvite) ? rawInvite : null;
    if (rawInvite) {
      params.delete('invite');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }

    void (async () => {
      const authState = await fetchAuthState();
      if (!active) return;
      setAuthConfigured(authState.configured);
      setGoogleClientId(authState.googleClientId);
      setUser(authState.user);

      if (authState.user) {
        try {
          const f = await fetchFriends();
          if (active) setIncomingRequestCount(f.incomingRequests.length);
        } catch {
          // Ignore transient error
        }
        if (inviteCode) {
          const inviter = await lookupInvite(inviteCode);
          if (active && inviter && inviter.username !== authState.user.username) {
            setPendingInviteCode(inviteCode);
            setPendingInviter(inviter);
          }
        }
      } else if (inviteCode && authState.configured) {
        const inviter = await lookupInvite(inviteCode);
        if (active && inviter) {
          setPendingInviteCode(inviteCode);
          setPendingInviter(inviter);
          setAuthModalOpen(true);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [announce]);

  // Auto-sync today's completed daily score to the private friends leaderboard
  useEffect(() => {
    if (!user || !dailyProgress.completed) return;
    const syncKey = `${user.id}:${daily.dateKey}:${dailyProgress.totalScore}`;
    if (syncedScoreKeyRef.current === syncKey) return;
    syncedScoreKeyRef.current = syncKey;

    const roundScores: number[] = [];
    const roundGuesses: number[][] = [];
    for (let i = 0; i < ROUNDS_PER_EDITION; i += 1) {
      const r = dailyProgress.results[i];
      roundScores.push(r ? r.score : 0);
      roundGuesses.push(r ? r.guess : []);
    }

    void submitDailyScore({
      dateKey: daily.dateKey,
      editionNumber: daily.editionNumber,
      totalScore: dailyProgress.totalScore,
      roundScores,
      roundGuesses,
      currentStreak: stats.currentStreak,
      bestStreak: stats.maxStreak,
    }).catch(() => {
      syncedScoreKeyRef.current = null;
    });
  }, [user, daily.dateKey, daily.editionNumber, dailyProgress, stats.currentStreak, stats.maxStreak]);

  const handleConfirmPendingInvite = useCallback(async () => {
    if (!pendingInviteCode) return;
    const code = pendingInviteCode;
    setPendingInviteCode(null);
    setPendingInviter(null);
    try {
      const accepted = await acceptInviteLink(code);
      announce(`You and @${accepted.friend.username} are now friends!`);
      setFriendsInitialTab('friends');
      setFriendsModalOpen(true);
    } catch {
      announce('Could not accept invite link.');
    }
  }, [pendingInviteCode, announce]);

  const handleDismissPendingInvite = useCallback(() => {
    setPendingInviteCode(null);
    setPendingInviter(null);
  }, []);

  const handleAuthenticated = useCallback(
    async (loggedInUser: AuthUser) => {
      setUser(loggedInUser);
      if (pendingInviteCode) {
        const code = pendingInviteCode;
        setPendingInviteCode(null);
        setPendingInviter(null);
        try {
          const accepted = await acceptInviteLink(code);
          announce(`You and @${accepted.friend.username} are now friends!`);
          setFriendsInitialTab('friends');
          setFriendsModalOpen(true);
        } catch {
          // Ignore expired/self invite
        }
      }
      try {
        const f = await fetchFriends();
        setIncomingRequestCount(f.incomingRequests.length);
      } catch {
        // Ignore
      }
    },
    [pendingInviteCode, announce],
  );

  // Sync theme attribute, mobile browser theme-color, & persistence
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
    const metaTheme = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    if (metaTheme) {
      metaTheme.content = theme === 'dark' ? '#151922' : '#f5f1e8';
    }
  }, [theme]);

  // Unlock Web Audio on first user gesture and keep global mute synced
  useEffect(() => initAudioUnlock(), []);

  useEffect(() => {
    setAudioMuted(muted);
  }, [muted]);

  // Automatically roll over at 12:00 AM local time to refresh the daily edition
  useEffect(() => {
    const checkRollover = () => {
      const next = getLocalDateKey();
      setTodayDateKey((prev) => (prev === next ? prev : next));
    };

    const timeoutId = window.setTimeout(checkRollover, getMsUntilNextDaily() + 250);
    const intervalId = window.setInterval(checkRollover, 60_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkRollover();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', checkRollover);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', checkRollover);
    };
  }, [todayDateKey]);

  useEffect(() => {
    if (lastDailyDateKeyRef.current === daily.dateKey) {
      return;
    }
    lastDailyDateKeyRef.current = daily.dateKey;
    setDailyProgress(loadDailyProgress(daily.dateKey, daily.editionNumber, daily.puzzles));
    setSummaryOpen(false);
    setHoveredIndex(null);
    setActiveDivider(null);
    announce(`Edition No. ${daily.editionNumber} is now live.`);
  }, [daily, announce]);

  const handleToggleTheme = () => {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    playToggleSound(next === 'light', muted);
    setTheme(next);
  };

  const handleToggleMute = () => {
    const next = !muted;
    saveMuted(next);
    setAudioMuted(next);
    if (!next) {
      playToggleSound(true, false);
    }
    setMuted(next);
  };

  // Active edition context
  const activeEditionNumber =
    mode === 'daily' ? daily.editionNumber : archiveEditionNumber;
  const activeDateKey =
    mode === 'daily' ? daily.dateKey : `archive-${archiveEditionNumber}`;
  const activeEditionPuzzles =
    mode === 'daily' ? daily.puzzles : archivePuzzles;
  const activeProgress =
    mode === 'daily' ? dailyProgress : archiveProgress;

  const commitProgress = useCallback(
    (next: DailyProgress) => {
      if (mode === 'daily') {
        setDailyProgress(next);
        saveDailyProgress(next);
      } else if (mode === 'archive') {
        setArchiveProgress(next);
        saveArchiveProgress(next);
      }
    },
    [mode]
  );

  const activePuzzle: Puzzle | undefined =
    mode === 'practice'
      ? practicePuzzle
      : activeEditionPuzzles[activeProgress.currentRound];

  const revealedResult: RoundResult | null =
    mode === 'practice'
      ? practiceResult
      : activeProgress.results[activeProgress.currentRound] ?? null;

  const isRevealed = Boolean(revealedResult);

  const currentGuess: number[] = useMemo(() => {
    if (!activePuzzle) return [];
    if (revealedResult) return revealedResult.guess;
    if (mode === 'practice') return practiceGuess;
    return (
      activeProgress.draftGuesses[activeProgress.currentRound] ??
      createInitialGuess(activePuzzle.ingredients.length)
    );
  }, [
    activePuzzle,
    revealedResult,
    mode,
    practiceGuess,
    activeProgress.draftGuesses,
    activeProgress.currentRound,
  ]);

  const currentLocked: boolean[] = useMemo(() => {
    if (!activePuzzle) return [];
    if (mode === 'practice') return practiceLocked;
    return (
      activeProgress.lockedLayers[activeProgress.currentRound] ??
      activePuzzle.ingredients.map(() => false)
    );
  }, [
    activePuzzle,
    mode,
    practiceLocked,
    activeProgress.lockedLayers,
    activeProgress.currentRound,
  ]);

  const currentActual: number[] | undefined = revealedResult?.actual;

  const handleFirstInteract = useCallback(() => {
    setHasInteracted(true);
  }, []);

  const handleChangeGuess = useCallback(
    (nextGuess: number[]) => {
      if (isRevealed) return;
      setHasInteracted(true);
      setHasAdjustedFirstMix(true);
      setArmedDefaultPour(false);
      if (mode === 'practice') {
        setPracticeGuess(nextGuess);
        return;
      }
      const round = activeProgress.currentRound;
      commitProgress({
        ...activeProgress,
        draftGuesses: {
          ...activeProgress.draftGuesses,
          [round]: nextGuess,
        },
      });
    },
    [isRevealed, mode, activeProgress, commitProgress]
  );

  const handleToggleLock = useCallback(
    (index: number) => {
      if (isRevealed) return;
      setHasInteracted(true);
      const nextLockState = !currentLocked[index];
      playLockSound(nextLockState, muted);
      const nextLocked = currentLocked.map((val, idx) =>
        idx === index ? nextLockState : val
      );
      if (mode === 'practice') {
        setPracticeLocked(nextLocked);
        return;
      }
      const round = activeProgress.currentRound;
      commitProgress({
        ...activeProgress,
        lockedLayers: {
          ...activeProgress.lockedLayers,
          [round]: nextLocked,
        },
      });
    },
    [isRevealed, muted, currentLocked, mode, activeProgress, commitProgress]
  );

  const handleResetMix = useCallback(() => {
    if (isRevealed || !activePuzzle) return;
    playButtonClick(muted, 'soft');
    const even = createInitialGuess(activePuzzle.ingredients.length);
    const unlocked = activePuzzle.ingredients.map(() => false);
    setArmedDefaultPour(false);
    if (mode === 'practice') {
      setPracticeGuess(even);
      setPracticeLocked(unlocked);
      announce('Reset mix to even split.');
      return;
    }
    const round = activeProgress.currentRound;
    commitProgress({
      ...activeProgress,
      draftGuesses: {
        ...activeProgress.draftGuesses,
        [round]: even,
      },
      lockedLayers: {
        ...activeProgress.lockedLayers,
        [round]: unlocked,
      },
    });
    announce('Reset mix to even split.');
  }, [isRevealed, activePuzzle, muted, mode, activeProgress, commitProgress, announce]);

  const isMixModified = useMemo(() => {
    if (!activePuzzle || isRevealed) return false;
    if (currentLocked.some(Boolean)) return true;
    const even = createInitialGuess(activePuzzle.ingredients.length);
    return currentGuess.some((val, idx) => val !== even[idx]);
  }, [activePuzzle, isRevealed, currentLocked, currentGuess]);

  const handleDismissCoach = useCallback(() => {
    playButtonClick(muted, 'soft');
    setOnboardingDone(true);
    setArmedDefaultPour(false);
    saveOnboardingDone(true);
  }, [muted]);

  const handlePourAndReveal = () => {
    if (isRevealed || !activePuzzle) return;

    // On a brand-new player's first question, guard against accidentally submitting
    // the untouched 25/25/25/25 default before they discover how to adjust layers.
    if (!onboardingDone && !hasAdjustedFirstMix && !armedDefaultPour) {
      playButtonClick(muted, 'soft');
      setArmedDefaultPour(true);
      setCoachNudgePulse((n) => n + 1);
      announce(
        'Move a copper handle, tap minus or plus, or type a percentage first to set your guess, or tap Pour and Reveal again to submit an equal split.'
      );
      return;
    }

    if (!onboardingDone) {
      setOnboardingDone(true);
      saveOnboardingDone(true);
    }
    setArmedDefaultPour(false);

    const actual = activePuzzle.ingredients.map((ing) => ing.percentage);
    const score = calculatePurityScore(currentGuess, actual);
    const result: RoundResult = {
      puzzleId: activePuzzle.id,
      guess: [...currentGuess],
      actual,
      score,
      revealedAt: new Date().toISOString(),
    };

    playPourRevealSound(score, muted);
    setRevealPulse((p) => p + 1);

    announce(
      `Specimen revealed: ${activePuzzle.title}. Purity score ${score} out of 100.`
    );

    if (mode === 'practice') {
      setPracticeResult(result);
      setPracticeSessionTotal((sum) => sum + score);
      setPracticeSessionDone((cnt) => cnt + 1);
      return;
    }

    const round = activeProgress.currentRound;
    const nextResults: Record<number, RoundResult> = {
      ...activeProgress.results,
      [round]: result,
    };
    const nextTotalScore = sumResultsScore(nextResults);
    const allDone = Object.keys(nextResults).length >= ROUNDS_PER_EDITION;
    const wasAlreadyCompleted = activeProgress.completed;

    const nextProgress: DailyProgress = {
      ...activeProgress,
      results: nextResults,
      totalScore: nextTotalScore,
      completed: wasAlreadyCompleted || allDone,
    };

    commitProgress(nextProgress);

    if (allDone && !wasAlreadyCompleted) {
      const updatedStats = recordEditionCompletion(
        activeEditionNumber,
        activeDateKey,
        nextTotalScore,
        mode === 'daily'
      );
      setStats(updatedStats);
      playCompleteChord(nextTotalScore, muted);
    }
  };

  const handleSelectRound = (roundIndex: number) => {
    if (mode === 'practice') return;
    playTabSelect(muted, roundIndex);
    setHoveredIndex(null);
    setActiveDivider(null);
    setArmedDefaultPour(false);
    commitProgress({
      ...activeProgress,
      currentRound: roundIndex,
    });
  };

  const resetPracticeTo = useCallback(
    (category: PuzzleCategory | 'all', index: number, incrementCount: boolean) => {
      const pool = getPracticePuzzles(category);
      const target = pool[index] ?? pool[0];
      setPracticeCategory(category);
      setPracticeIndex(index);
      setPracticeGuess(createInitialGuess(target?.ingredients.length ?? 3));
      setPracticeLocked((target?.ingredients ?? []).map(() => false));
      setPracticeResult(null);
      setHoveredIndex(null);
      setActiveDivider(null);
      if (incrementCount) {
        setPracticeCount((c) => c + 1);
      }
    },
    []
  );

  const handleNextSpecimen = () => {
    playButtonClick(muted, 'primary');
    setHoveredIndex(null);
    setActiveDivider(null);
    setArmedDefaultPour(false);
    if (mode === 'practice') {
      const poolLen = practicePool.length;
      let nextCursor = practiceCursorRef.current + 1;
      if (nextCursor >= practiceDeckRef.current.length || practiceDeckRef.current.length !== poolLen) {
        practiceDeckRef.current = buildShuffledIndices(poolLen, practiceIndex);
        nextCursor = 0;
      }
      practiceCursorRef.current = nextCursor;
      const nextIdx = practiceDeckRef.current[nextCursor] ?? 0;
      resetPracticeTo(practiceCategory, nextIdx, true);
      return;
    }

    // Advance to next unrevealed round, or next sequential round
    let nextRound = -1;
    for (let i = activeProgress.currentRound + 1; i < ROUNDS_PER_EDITION; i++) {
      if (!activeProgress.results[i]) {
        nextRound = i;
        break;
      }
    }
    if (nextRound === -1) {
      for (let i = 0; i < ROUNDS_PER_EDITION; i++) {
        if (!activeProgress.results[i]) {
          nextRound = i;
          break;
        }
      }
    }
    if (nextRound === -1) {
      nextRound = Math.min(
        ROUNDS_PER_EDITION - 1,
        activeProgress.currentRound + 1
      );
    }

    commitProgress({
      ...activeProgress,
      currentRound: nextRound,
    });
  };

  const handleSelectArchiveEdition = (editionNumber: number) => {
    if (editionNumber > daily.editionNumber) {
      return;
    }
    playButtonClick(muted, 'primary');
    setArchiveOpen(false);
    if (editionNumber === daily.editionNumber) {
      setMode('daily');
      setScreen('play');
      setHoveredIndex(null);
      setActiveDivider(null);
      return;
    }
    const puzzles = getEditionByNumber(editionNumber);
    setArchiveEditionNumber(editionNumber);
    setArchiveProgress(loadArchiveProgress(editionNumber, puzzles));
    setMode('archive');
    setScreen('play');
    setHoveredIndex(null);
    setActiveDivider(null);
  };

  const launchPractice = (category: PuzzleCategory | 'all') => {
    const pool = getPracticePuzzles(category);
    practiceDeckRef.current = buildShuffledIndices(pool.length);
    practiceCursorRef.current = 0;
    const firstIdx = practiceDeckRef.current[0] ?? 0;
    setMode('practice');
    setScreen('play');
    resetPracticeTo(category, firstIdx, false);
    setPracticeCount(1);
    setPracticeSessionTotal(0);
    setPracticeSessionDone(0);
  };

  const handleLaunchPractice = (category: PuzzleCategory | 'all') => {
    const pitchStep = Math.max(0, PRACTICE_CATEGORY_ORDER.indexOf(category));
    playTabSelect(muted, pitchStep);
    setArchiveOpen(false);
    launchPractice(category);
  };

  const handleChangePracticeCategory = (category: PuzzleCategory | 'all') => {
    const pitchStep = Math.max(0, PRACTICE_CATEGORY_ORDER.indexOf(category));
    playTabSelect(muted, pitchStep);
    const pool = getPracticePuzzles(category);
    practiceDeckRef.current = buildShuffledIndices(pool.length);
    practiceCursorRef.current = 0;
    const firstIdx = practiceDeckRef.current[0] ?? 0;
    resetPracticeTo(category, firstIdx, false);
  };

  const handleReturnToDaily = () => {
    playButtonClick(muted, 'primary');
    setMode('daily');
    setScreen('play');
    setHoveredIndex(null);
    setActiveDivider(null);
    setArmedDefaultPour(false);
  };

  const practiceAvgScore =
    practiceSessionDone > 0
      ? Math.round(practiceSessionTotal / practiceSessionDone)
      : null;

  const handleGoHome = () => {
    playButtonClick(muted, 'soft');
    setHoveredIndex(null);
    setActiveDivider(null);
    setScreen('home');
  };

  const hasNextUnrevealed =
    mode !== 'practice' &&
    Array.from({ length: ROUNDS_PER_EDITION }).some(
      (_, idx) => !activeProgress.results[idx]
    );

  const anyOverlayOpen =
    summaryOpen ||
    archiveOpen ||
    settingsOpen ||
    howToPlayOpen ||
    statsOpen ||
    authModalOpen ||
    friendsModalOpen;

  const nextShortcutRef = useRef<() => void>(() => {});
  nextShortcutRef.current = () => {
    if (!isRevealed) return;
    if (mode !== 'practice' && (activeProgress.completed || !hasNextUnrevealed)) {
      playModalSound(true, muted);
      setSummaryOpen(true);
    } else {
      handleNextSpecimen();
    }
  };

  useEffect(() => {
    if (screen !== 'play' || !isRevealed || anyOverlayOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.isComposing) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'BUTTON' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'A' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      nextShortcutRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, isRevealed, anyOverlayOpen]);

  const showFirstTimeCoach = !onboardingDone && !isRevealed;
  const showDragCoach = showFirstTimeCoach && !hasAdjustedFirstMix;

  if (screen === 'play' && !activePuzzle) {
    return null;
  }

  return (
    <div className="relative min-h-dvh bg-[var(--cc-canvas)] text-[var(--cc-ink)]">
      <AmbientLabScene
        theme={theme}
        dragActive={activeDivider !== null}
        revealPulse={revealPulse}
      />

      <div className="relative z-10 flex min-h-dvh flex-col">
        <Header
          screen={screen}
          mode={mode}
          editionNumber={activeEditionNumber}
          dateKey={daily.dateKey}
          muted={muted}
          theme={theme}
          incomingRequestCount={incomingRequestCount}
          onGoHome={handleGoHome}
          onOpenHowToPlay={() => {
            playModalSound(true, muted);
            setHowToPlayOpen(true);
          }}
          onOpenStats={() => {
            playModalSound(true, muted);
            setStatsOpen(true);
          }}
          onOpenSettings={() => {
            playModalSound(true, muted);
            setSettingsOpen(true);
          }}
          onToggleMute={handleToggleMute}
          onToggleTheme={handleToggleTheme}
        />

        {user && pendingInviteCode && pendingInviter && (
          <div
            role="region"
            aria-label="Friend invite confirmation"
            className="mx-auto mt-3 flex w-[calc(100%-24px)] max-w-xl flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--cc-primary)]/40 bg-[var(--cc-surface)] px-4 py-3 text-xs text-[var(--cc-ink)] shadow-sm"
          >
            <p className="min-w-0 flex-1">
              <strong>{pendingInviter.displayName}</strong>{' '}
              <span className="font-mono-num text-[var(--cc-ink-secondary)]">
                (@{pendingInviter.username})
              </span>{' '}
              invited you to be friends.
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => void handleConfirmPendingInvite()}
                className="ui-press rounded-full bg-[var(--cc-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--cc-primary-ink)] hover:bg-[var(--cc-primary-hover)]"
              >
                Accept
              </button>
              <button
                type="button"
                onClick={handleDismissPendingInvite}
                className="ui-press rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]"
              >
                Decline
              </button>
            </div>
          </div>
        )}

        {screen === 'home' ? (
          <HomePage
            editionNumber={daily.editionNumber}
            dateKey={daily.dateKey}
            dailyProgress={dailyProgress}
            stats={stats}
            muted={muted}
            onStartDaily={() => {
              playButtonClick(muted, 'primary');
              setMode('daily');
              setScreen('play');
              setHoveredIndex(null);
              setActiveDivider(null);
            }}
            onOpenArchive={() => {
              playModalSound(true, muted);
              setArchiveOpen(true);
            }}
            onStartPractice={() => {
              playButtonClick(muted, 'secondary');
              launchPractice('all');
            }}
            onOpenHowToPlay={() => {
              playModalSound(true, muted);
              setHowToPlayOpen(true);
            }}
            onOpenSummary={() => {
              playModalSound(true, muted);
              setMode('daily');
              setSummaryOpen(true);
            }}
            onOpenStats={() => {
              playModalSound(true, muted);
              setStatsOpen(true);
            }}
          />
        ) : (
          activePuzzle && (
            <>
              <ProgressRail
                mode={mode}
                currentRound={activeProgress.currentRound}
                results={activeProgress.results}
                completed={activeProgress.completed}
                totalScore={activeProgress.totalScore}
                onSelectRound={handleSelectRound}
                onOpenSummary={() => {
                  playModalSound(true, muted);
                  setSummaryOpen(true);
                }}
                onReturnToDaily={handleReturnToDaily}
                practiceCategory={practiceCategory}
                onChangePracticeCategory={handleChangePracticeCategory}
                practiceScore={practiceResult?.score ?? null}
                practiceCount={practiceCount}
                practiceAvgScore={practiceAvgScore}
              />

              <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-3.5 py-1.5 sm:px-6 sm:py-2.5">
                {/* Soft studio spotlight halo centering the specimen & vessel */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-10 -z-10 mx-auto h-[420px] w-full max-w-[780px] rounded-full"
                  style={{ background: 'var(--cc-vessel-halo)' }}
                />

                {/* Keyed specimen stage for crisp editorial entrance between rounds */}
                <div
                  key={`${mode}-${activeEditionNumber}-${activePuzzle.id}`}
                  className="cc-stage-enter flex w-full flex-col items-center"
                >
                  {/* 1. Compact Centered Specimen Masthead */}
                  <div
                    role="region"
                    aria-label="Current specimen"
                    className="flex w-full max-w-2xl items-center justify-center gap-3 sm:gap-3.5"
                  >
                    <div className="ui-card-lift shrink-0 rounded-[14px] border border-[var(--cc-border)] bg-[var(--cc-surface)]/88 p-1.5 shadow-xs backdrop-blur-md sm:rounded-[16px] sm:p-2">
                      <SpecimenIllustration
                        id={activePuzzle.illustration}
                        size={46}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-num text-[10px] font-semibold uppercase tracking-[0.11em] text-[var(--cc-copper-ink)] sm:text-[11px] sm:tracking-[0.14em]">
                          {CATEGORY_META[activePuzzle.category].label}
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-[10px] text-[var(--cc-border-strong)]"
                        >
                          ·
                        </span>
                        <span className="rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface)]/90 px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--cc-ink-secondary)] sm:text-[10.5px]">
                          {activePuzzle.basis}
                        </span>
                      </div>
                      <h1 className="mt-0.5 font-display text-[21px] font-medium leading-[1.08] text-[var(--cc-ink)] [text-wrap:balance] sm:text-[28px]">
                        {activePuzzle.title}
                      </h1>
                      <p className="mt-0.5 text-[12.5px] leading-snug text-[var(--cc-ink-secondary)] [text-wrap:pretty] sm:text-[14px]">
                        {activePuzzle.prompt}
                      </p>
                    </div>
                  </div>

                  {/* 1b. Compact First-Time Step Coach (shown only until first Pour & Reveal) */}
                  {showFirstTimeCoach && (
                    <aside
                      aria-label="Quick start guide"
                      className={`mt-1.5 flex w-full max-w-2xl items-center justify-between gap-2 rounded-[12px] border px-2.5 py-1.5 shadow-xs backdrop-blur-md transition-[border-color,background-color] duration-200 sm:mt-2 sm:px-3 ${
                        hasAdjustedFirstMix
                          ? 'border-[var(--cc-primary)]/45 bg-[var(--cc-surface)]/92'
                          : 'border-[var(--cc-copper)]/65 bg-[var(--cc-surface)]/92'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] ${
                            hasAdjustedFirstMix
                              ? 'bg-[var(--cc-primary)] text-[var(--cc-primary-ink)]'
                              : 'bg-[var(--cc-copper)] text-[var(--cc-primary-ink)]'
                          }`}
                        >
                          {hasAdjustedFirstMix ? (
                            <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                          ) : (
                            <ChevronsUpDown className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          {hasAdjustedFirstMix ? (
                            <p className="text-[11.5px] leading-snug text-[var(--cc-ink)] [text-wrap:pretty] sm:text-[12.5px]">
                              <span className="font-semibold text-[var(--cc-primary)]">
                                Step 2 of 2:
                              </span>{' '}
                              Keep tuning or lock a layer, then tap{' '}
                              <span className="font-semibold">Pour &amp; Reveal</span>{' '}
                              below the jar.
                            </p>
                          ) : (
                            <p className="text-[11.5px] leading-snug text-[var(--cc-ink)] [text-wrap:pretty] sm:text-[12.5px]">
                              <span className="font-semibold text-[var(--cc-copper-ink)]">
                                Step 1 of 2:
                              </span>{' '}
                              Drag handles, tap{' '}
                              <span className="font-mono-num font-semibold">− / +</span>, or type any{' '}
                              <span className="font-mono-num font-semibold">%</span> to mix.
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleDismissCoach}
                        aria-label="Dismiss quick start guide"
                        title="Dismiss tip"
                        className="ui-press hit-target-44 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--cc-muted)] hover:bg-[var(--cc-surface-subtle)] hover:text-[var(--cc-ink)]"
                      >
                        <X className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </aside>
                  )}

                  {/* 2. Dead-Center Hero ConcoctVessel + Persistent Action Dock right beneath the jar */}
                  <div className="mt-1 flex w-full max-w-[920px] items-center justify-center pb-3 sm:mt-1.5">
                    <ConcoctVessel
                      ingredients={activePuzzle.ingredients}
                      guess={currentGuess}
                      actual={currentActual}
                      revealed={isRevealed}
                      locked={currentLocked}
                      theme={theme}
                      onChangeGuess={handleChangeGuess}
                      onToggleLock={handleToggleLock}
                      onFirstInteract={handleFirstInteract}
                      muted={muted}
                      hoveredIndex={hoveredIndex}
                      onHoverIndex={setHoveredIndex}
                      onActiveDividerChange={setActiveDivider}
                      showDragCoach={showDragCoach}
                      coachNudgePulse={coachNudgePulse}
                      actionSlot={
                        !isRevealed ? (
                          <>
                            <div className="flex flex-wrap items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={handlePourAndReveal}
                                className="cc-key-primary group inline-flex min-h-[46px] min-w-[216px] items-center justify-center gap-2 rounded-[10px] px-6 py-2 text-[14.5px] font-semibold sm:min-h-[48px] sm:min-w-[232px] sm:px-7 sm:text-[15px]"
                              >
                                <FlaskConical
                                  className="cc-flask-tilt h-[17px] w-[17px] shrink-0"
                                  strokeWidth={1.85}
                                  aria-hidden="true"
                                />
                                <span>
                                  {armedDefaultPour
                                    ? 'Pour Even Split Anyway'
                                    : 'Pour & Reveal'}
                                </span>
                              </button>

                              {isMixModified && (
                                <button
                                  type="button"
                                  onClick={handleResetMix}
                                  aria-label="Reset mix to even split"
                                  title="Reset to even split"
                                  className="cc-key-secondary inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-[10px] px-3.5 py-2 text-xs font-semibold text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)] sm:min-h-[48px]"
                                >
                                  <RotateCcw
                                    className="h-3.5 w-3.5 shrink-0"
                                    strokeWidth={1.85}
                                    aria-hidden="true"
                                  />
                                  <span>Reset</span>
                                </button>
                              )}
                            </div>

                            {armedDefaultPour ? (
                              <p
                                role="status"
                                className="max-w-sm text-center text-xs font-medium text-[var(--cc-copper-ink)] [text-wrap:pretty]"
                              >
                                Drag a handle, tap − / +, or type a % first — or tap again to pour an even split.
                              </p>
                            ) : (
                              !hasInteracted &&
                              !showFirstTimeCoach && (
                                <p className="text-center text-[11.5px] text-[var(--cc-ink-secondary)]">
                                  Drag handles, tap − / +, or type any % directly
                                </p>
                              )
                            )}
                          </>
                        ) : (
                          revealedResult && (
                            <div className="flex flex-wrap items-center justify-center gap-2.5">
                              {(() => {
                                const tone = getScoreTone(revealedResult.score);
                                const pill = TONE_PILL_STYLE[tone];
                                return (
                                  <span
                                    className="ui-badge-pop inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--cc-border)] px-3 py-1.5 font-mono-num text-xs font-semibold shadow-xs sm:min-h-[46px] sm:px-3.5 sm:text-[13px]"
                                    style={{
                                      backgroundColor: pill.bg,
                                      color: pill.fg,
                                    }}
                                  >
                                    <span className="text-[14px] font-bold sm:text-[15px]">
                                      {revealedResult.score}
                                    </span>
                                    <span className="opacity-75">/100</span>
                                    <span aria-hidden="true" className="opacity-45">
                                      ·
                                    </span>
                                    <span className="font-sans text-[11.5px] font-semibold sm:text-xs">
                                      {pill.label}
                                    </span>
                                  </span>
                                );
                              })()}

                              {mode !== 'practice' &&
                              (activeProgress.completed || !hasNextUnrevealed) ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    playModalSound(true, muted);
                                    setSummaryOpen(true);
                                  }}
                                  className="cc-key-primary group inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] px-5 py-2 text-sm font-semibold sm:min-h-[46px] sm:px-6"
                                >
                                  <FileText
                                    className="h-[17px] w-[17px] shrink-0"
                                    strokeWidth={1.85}
                                    aria-hidden="true"
                                  />
                                  <span>View Lab Report</span>
                                  <kbd className="hidden rounded bg-white/15 px-1.5 py-0.5 font-mono-num text-[10px] font-medium opacity-80 sm:inline">
                                    ↵
                                  </kbd>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={handleNextSpecimen}
                                  className="cc-key-primary group inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] ps-5 pe-4 py-2 text-sm font-semibold sm:min-h-[46px] sm:ps-6 sm:pe-5"
                                >
                                  {mode === 'practice' ? (
                                    <>
                                      <Shuffle
                                        className="h-[16px] w-[16px] shrink-0"
                                        strokeWidth={1.85}
                                        aria-hidden="true"
                                      />
                                      <span>Next Specimen</span>
                                    </>
                                  ) : (
                                    <>
                                      <span>Next Specimen</span>
                                      <ArrowRight
                                        className="ui-arrow-nudge h-[17px] w-[17px] shrink-0"
                                        strokeWidth={1.85}
                                        aria-hidden="true"
                                      />
                                    </>
                                  )}
                                  <kbd className="hidden rounded bg-white/15 px-1.5 py-0.5 font-mono-num text-[10px] font-medium opacity-80 sm:inline">
                                    ↵
                                  </kbd>
                                </button>
                              )}
                            </div>
                          )
                        )
                      }
                      afterActionSlot={
                        isRevealed && revealedResult ? (
                          <RevealCard
                            puzzle={activePuzzle}
                            score={revealedResult.score}
                          />
                        ) : undefined
                      }
                    />
                  </div>
                </div>
              </main>
            </>
          )
        )}

        {/* Pre-mounted polite live region for screen readers */}
        <div role="status" aria-live="polite" className="sr-only">
          {announcement}
        </div>

        {/* Overlays & Drawers */}
        <SummaryModal
          open={summaryOpen}
          mode={mode}
          theme={theme}
          muted={muted}
          editionNumber={activeEditionNumber}
          dateKey={activeDateKey}
          puzzles={activeEditionPuzzles}
          results={activeProgress.results}
          totalScore={activeProgress.totalScore}
          stats={stats}
          user={user}
          onClose={() => {
            playModalSound(false, muted);
            setSummaryOpen(false);
          }}
          onInspectRound={(idx) => {
            setSummaryOpen(false);
            handleSelectRound(idx);
          }}
          onOpenFriends={() => {
            playModalSound(true, muted);
            setFriendsInitialTab('board');
            setFriendsModalOpen(true);
          }}
          onOpenAuth={() => {
            playModalSound(true, muted);
            setAuthModalOpen(true);
          }}
          onOpenArchive={() => {
            playModalSound(true, muted);
            setSummaryOpen(false);
            setArchiveOpen(true);
          }}
          onStartPractice={() => {
            playButtonClick(muted, 'secondary');
            setSummaryOpen(false);
            launchPractice('all');
          }}
          onAnnounce={announce}
        />

        <ArchiveDrawer
          open={archiveOpen}
          mode={mode}
          activeEditionNumber={archiveEditionNumber}
          dailyEditionNumber={daily.editionNumber}
          dailyProgress={dailyProgress}
          onClose={() => {
            playModalSound(false, muted);
            setArchiveOpen(false);
          }}
          onSelectEdition={handleSelectArchiveEdition}
          onLaunchPractice={handleLaunchPractice}
        />

        <HowToPlayModal
          open={howToPlayOpen}
          isPlaying={screen === 'play'}
          muted={muted}
          onClose={() => {
            playModalSound(false, muted);
            setHowToPlayOpen(false);
          }}
          onConfirm={() => {
            playButtonClick(muted, 'primary');
            setHowToPlayOpen(false);
            if (screen === 'home') {
              setMode('daily');
              setScreen('play');
              setHoveredIndex(null);
              setActiveDivider(null);
            }
          }}
        />

        <SettingsDrawer
          open={settingsOpen}
          editionNumber={daily.editionNumber}
          muted={muted}
          theme={theme}
          user={user}
          stats={stats}
          incomingRequestCount={incomingRequestCount}
          onClose={() => {
            playModalSound(false, muted);
            setSettingsOpen(false);
          }}
          onOpenAuth={() => {
            playModalSound(true, muted);
            setAuthModalOpen(true);
          }}
          onOpenFriends={(tab = 'board') => {
            playModalSound(true, muted);
            setFriendsInitialTab(tab);
            setFriendsModalOpen(true);
          }}
          onOpenStats={() => {
            playModalSound(true, muted);
            setStatsOpen(true);
          }}
          onOpenHowToPlay={() => {
            playModalSound(true, muted);
            setHowToPlayOpen(true);
          }}
          onOpenArchive={() => {
            playModalSound(true, muted);
            setArchiveOpen(true);
          }}
          onStartPractice={() => {
            playButtonClick(muted, 'secondary');
            launchPractice('all');
          }}
          onToggleMute={handleToggleMute}
          onToggleTheme={handleToggleTheme}
        />

        <StatsModal
          open={statsOpen}
          stats={stats}
          onClose={() => {
            playModalSound(false, muted);
            setStatsOpen(false);
          }}
        />

        <AuthModal
          open={authModalOpen}
          configured={authConfigured}
          googleClientId={googleClientId}
          pendingInviter={pendingInviter}
          onClose={() => {
            playModalSound(false, muted);
            setAuthModalOpen(false);
          }}
          onAuthenticated={(loggedInUser) => {
            void handleAuthenticated(loggedInUser);
          }}
        />

        {user && (
          <FriendsModal
            open={friendsModalOpen}
            initialTab={friendsInitialTab}
            user={user}
            dateKey={daily.dateKey}
            editionNumber={daily.editionNumber}
            onClose={() => {
              playModalSound(false, muted);
              setFriendsModalOpen(false);
            }}
            onUserUpdated={(updated) => setUser(updated)}
            onSignedOut={() => {
              setUser(null);
              setIncomingRequestCount(0);
              syncedScoreKeyRef.current = null;
            }}
            onIncomingCountChange={setIncomingRequestCount}
          />
        )}
      </div>
    </div>
  );
}

export default App;
