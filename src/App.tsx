import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import {
  CATEGORY_META,
  getDailyEdition,
  getEditionByNumber,
  getPracticePuzzles,
  ROUNDS_PER_EDITION,
} from './data/puzzles';
import {
  calculatePurityScore,
  createInitialGuess,
  nudgeIngredient,
} from './lib/scoring';
import {
  loadArchiveProgress,
  loadDailyProgress,
  loadMuted,
  loadStats,
  loadTheme,
  recordEditionCompletion,
  saveArchiveProgress,
  saveDailyProgress,
  saveMuted,
  saveTheme,
} from './lib/storage';
import {
  playCompleteChord,
  playLockSound,
  playPourRevealSound,
} from './lib/audio';
import { ConcoctVessel } from './components/ConcoctVessel';
import { FormulaControls } from './components/FormulaControls';
import { Header } from './components/Header';
import { ProgressRail } from './components/ProgressRail';
import { RevealCard } from './components/RevealCard';
import { SummaryModal } from './components/SummaryModal';
import { ArchiveDrawer } from './components/ArchiveDrawer';
import { HowToPlayModal } from './components/HowToPlayModal';
import { StatsModal } from './components/StatsModal';
import type {
  DailyProgress,
  GameMode,
  PlayerStats,
  Puzzle,
  PuzzleCategory,
  RoundResult,
  ThemeMode,
} from './types/game';

function createFreshProgress(
  editionNumber: number,
  dateKey: string,
  puzzles: Puzzle[]
): DailyProgress {
  const draftGuesses: Record<number, number[]> = {};
  const lockedLayers: Record<number, boolean[]> = {};
  puzzles.forEach((puzzle, idx) => {
    draftGuesses[idx] = createInitialGuess(puzzle.ingredients.length);
    lockedLayers[idx] = puzzle.ingredients.map(() => false);
  });
  return {
    editionNumber,
    dateKey,
    currentRound: 0,
    draftGuesses,
    lockedLayers,
    results: {},
    completed: false,
    totalScore: 0,
  };
}

function sumResultsScore(results: Record<number, RoundResult>): number {
  return Object.values(results).reduce((acc, item) => acc + item.score, 0);
}

function pickNextPracticeIndex(length: number, currentIndex: number): number {
  if (length <= 1) return 0;
  let next = Math.floor(Math.random() * length);
  if (next === currentIndex) {
    next = (currentIndex + 1) % length;
  }
  return next;
}

export function App() {
  const daily = useMemo(() => getDailyEdition(), []);

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [muted, setMuted] = useState<boolean>(() => loadMuted());
  const [mode, setMode] = useState<GameMode>('daily');
  const [stats, setStats] = useState<PlayerStats>(() => loadStats());

  const [dailyProgress, setDailyProgress] = useState<DailyProgress>(() => {
    const saved = loadDailyProgress(daily.dateKey);
    if (saved && saved.editionNumber === daily.editionNumber) {
      return saved;
    }
    return createFreshProgress(daily.editionNumber, daily.dateKey, daily.puzzles);
  });

  const [archiveEditionNumber, setArchiveEditionNumber] = useState<number>(1);
  const archivePuzzles = useMemo(
    () => getEditionByNumber(archiveEditionNumber),
    [archiveEditionNumber]
  );
  const [archiveProgress, setArchiveProgress] = useState<DailyProgress>(() => {
    const saved = loadArchiveProgress(1);
    const initialPuzzles = getEditionByNumber(1);
    return saved ?? createFreshProgress(1, `archive-1`, initialPuzzles);
  });

  // Practice mode state
  const [practiceCategory, setPracticeCategory] = useState<PuzzleCategory | 'all'>('all');
  const practicePool = useMemo(
    () => getPracticePuzzles(practiceCategory),
    [practiceCategory]
  );
  const [practiceIndex, setPracticeIndex] = useState<number>(0);
  const practicePuzzle = practicePool[practiceIndex] ?? practicePool[0];
  const [practiceGuess, setPracticeGuess] = useState<number[]>(() =>
    createInitialGuess(practicePuzzle?.ingredients.length ?? 3)
  );
  const [practiceLocked, setPracticeLocked] = useState<boolean[]>(() =>
    (practicePuzzle?.ingredients ?? []).map(() => false)
  );
  const [practiceResult, setPracticeResult] = useState<RoundResult | null>(null);
  const [practiceCount, setPracticeCount] = useState<number>(1);

  // UI & Modal state
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<string>('');

  const [summaryOpen, setSummaryOpen] = useState<boolean>(false);
  const [archiveOpen, setArchiveOpen] = useState<boolean>(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState<boolean>(false);
  const [statsOpen, setStatsOpen] = useState<boolean>(false);

  // Sync theme attribute & persistence
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  const announce = useCallback((message: string) => {
    setAnnouncement('');
    window.requestAnimationFrame(() => {
      setAnnouncement(message);
    });
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      saveMuted(next);
      return next;
    });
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

  const handleNudge = useCallback(
    (index: number, delta: number) => {
      if (isRevealed) return;
      setHasInteracted(true);
      const next = nudgeIngredient(currentGuess, index, delta, currentLocked);
      handleChangeGuess(next);
    },
    [isRevealed, currentGuess, currentLocked, handleChangeGuess]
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

  const handlePourAndReveal = () => {
    if (isRevealed || !activePuzzle) return;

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

    announce(
      `Specimen revealed: ${activePuzzle.title}. Purity score ${score} out of 100.`
    );

    if (mode === 'practice') {
      setPracticeResult(result);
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
    setHoveredIndex(null);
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
      if (incrementCount) {
        setPracticeCount((c) => c + 1);
      }
    },
    []
  );

  const handleNextSpecimen = () => {
    setHoveredIndex(null);
    if (mode === 'practice') {
      const nextIdx = pickNextPracticeIndex(practicePool.length, practiceIndex);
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
    const puzzles = getEditionByNumber(editionNumber);
    const saved = loadArchiveProgress(editionNumber);
    setArchiveEditionNumber(editionNumber);
    setArchiveProgress(
      saved ?? createFreshProgress(editionNumber, `archive-${editionNumber}`, puzzles)
    );
    setMode('archive');
    setHoveredIndex(null);
  };

  const handleLaunchPractice = (category: PuzzleCategory | 'all') => {
    setMode('practice');
    resetPracticeTo(category, 0, false);
    setPracticeCount(1);
  };

  const handleChangeMode = (nextMode: GameMode) => {
    setHoveredIndex(null);
    setMode(nextMode);
  };

  const hasNextUnrevealed =
    mode !== 'practice' &&
    Array.from({ length: ROUNDS_PER_EDITION }).some(
      (_, idx) => !activeProgress.results[idx]
    );

  if (!activePuzzle) {
    return null;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--cc-canvas)] text-[var(--cc-ink)]">
      <Header
        mode={mode}
        editionNumber={activeEditionNumber}
        dateKey={daily.dateKey}
        muted={muted}
        theme={theme}
        onChangeMode={handleChangeMode}
        onOpenArchive={() => setArchiveOpen(true)}
        onOpenHowToPlay={() => setHowToPlayOpen(true)}
        onOpenStats={() => setStatsOpen(true)}
        onToggleMute={handleToggleMute}
        onToggleTheme={handleToggleTheme}
      />

      <ProgressRail
        mode={mode}
        currentRound={activeProgress.currentRound}
        results={activeProgress.results}
        completed={activeProgress.completed}
        totalScore={activeProgress.totalScore}
        onSelectRound={handleSelectRound}
        onOpenSummary={() => setSummaryOpen(true)}
        practiceCategory={practiceCategory}
        onChangePracticeCategory={(cat) => resetPracticeTo(cat, 0, false)}
        practiceScore={practiceResult?.score ?? null}
        practiceCount={practiceCount}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6 sm:py-6">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-8">
          {/* Left Stage: Borosilicate Vessel */}
          <div className="min-w-0 rounded-[20px] border border-[var(--cc-border)] bg-[var(--cc-surface)] p-3 shadow-[var(--cc-shadow-card)] sm:p-5">
            <ConcoctVessel
              ingredients={activePuzzle.ingredients}
              guess={currentGuess}
              actual={currentActual}
              revealed={isRevealed}
              locked={currentLocked}
              onChangeGuess={handleChangeGuess}
              onFirstInteract={handleFirstInteract}
              muted={muted}
              hoveredIndex={hoveredIndex}
              onHoverIndex={setHoveredIndex}
            />

            <p
              aria-hidden={hasInteracted || isRevealed}
              className={`mt-2 text-center text-xs text-[var(--cc-muted)] transition-opacity duration-300 ${
                hasInteracted || isRevealed ? 'pointer-events-none opacity-0' : 'opacity-100'
              }`}
            >
              Drag the copper calipers or fine-tune each ingredient
            </p>
          </div>

          {/* Right Specimen Sheet: Title, Controls, Pour CTA / RevealCard */}
          <div className="min-w-0 space-y-4">
            <div>
              <h1 className="font-display text-[26px] font-medium leading-[1.15] text-[var(--cc-ink)] [text-wrap:balance] sm:text-[32px]">
                {activePuzzle.title}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--cc-ink-secondary)]">
                  {activePuzzle.basis} · {CATEGORY_META[activePuzzle.category].label}
                </span>
              </div>
            </div>

            <FormulaControls
              ingredients={activePuzzle.ingredients}
              guess={currentGuess}
              actual={currentActual}
              revealed={isRevealed}
              locked={currentLocked}
              onNudge={handleNudge}
              onToggleLock={handleToggleLock}
              hoveredIndex={hoveredIndex}
              onHoverIndex={setHoveredIndex}
            />

            {!isRevealed ? (
              <button
                type="button"
                onClick={handlePourAndReveal}
                className="ui-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--cc-primary)] px-5 py-3 text-[15px] font-semibold text-[var(--cc-primary-ink)] hover:bg-[var(--cc-primary-hover)]"
              >
                <FlaskConical
                  className="h-[18px] w-[18px] shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Pour &amp; Reveal</span>
              </button>
            ) : (
              revealedResult && (
                <RevealCard
                  puzzle={activePuzzle}
                  score={revealedResult.score}
                  mode={mode}
                  isEditionComplete={activeProgress.completed}
                  hasNextRound={hasNextUnrevealed}
                  onNext={handleNextSpecimen}
                  onViewReport={() => setSummaryOpen(true)}
                />
              )
            )}
          </div>
        </div>
      </main>

      {/* Pre-mounted polite live region for screen readers */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Overlays & Drawers */}
      <SummaryModal
        open={summaryOpen}
        mode={mode}
        theme={theme}
        editionNumber={activeEditionNumber}
        dateKey={activeDateKey}
        puzzles={activeEditionPuzzles}
        results={activeProgress.results}
        totalScore={activeProgress.totalScore}
        stats={stats}
        onClose={() => setSummaryOpen(false)}
        onInspectRound={handleSelectRound}
        onAnnounce={announce}
      />

      <ArchiveDrawer
        open={archiveOpen}
        mode={mode}
        activeEditionNumber={archiveEditionNumber}
        dailyEditionNumber={daily.editionNumber}
        onClose={() => setArchiveOpen(false)}
        onSelectEdition={handleSelectArchiveEdition}
        onLaunchPractice={handleLaunchPractice}
      />

      <HowToPlayModal
        open={howToPlayOpen}
        onClose={() => setHowToPlayOpen(false)}
      />

      <StatsModal
        open={statsOpen}
        stats={stats}
        onClose={() => setStatsOpen(false)}
      />
    </div>
  );
}

export default App;
