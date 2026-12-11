import React, { useId, useMemo } from 'react';
import { ArrowRight, Check, Lock, Minus, Plus, Unlock } from 'lucide-react';
import type { Ingredient, LayerPattern } from '../types/game';

export interface FormulaControlsProps {
  ingredients: Ingredient[];
  guess: number[];
  actual?: number[];
  revealed: boolean;
  locked: boolean[];
  onNudge: (index: number, delta: number) => void;
  onToggleLock: (index: number) => void;
  hoveredIndex: number | null;
  onHoverIndex: (idx: number | null) => void;
}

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

const SwatchPatternDefs: React.FC<{ uid: string }> = ({ uid }) => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <defs>
      <pattern
        id={`${uid}-sw-dots`}
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
      >
        <circle
          cx="3.5"
          cy="3.5"
          r="1.3"
          fill="currentColor"
          fillOpacity="0.28"
          style={{ color: 'var(--cc-ink)' }}
        />
      </pattern>
      <pattern
        id={`${uid}-sw-stripes`}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(42)"
      >
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="6"
          stroke="white"
          strokeWidth="1.4"
          strokeOpacity="0.3"
        />
      </pattern>
      <pattern
        id={`${uid}-sw-stipple`}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="1.5" cy="1.5" r="0.85" fill="white" fillOpacity="0.35" />
        <circle cx="4.5" cy="4.5" r="0.85" fill="white" fillOpacity="0.28" />
      </pattern>
      <pattern
        id={`${uid}-sw-crosshatch`}
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M 0 8 L 8 0 M 0 0 L 8 8"
          stroke="white"
          strokeWidth="1"
          strokeOpacity="0.25"
        />
      </pattern>
    </defs>
  </svg>
);

const IngredientSwatch: React.FC<{
  color: Ingredient['color'];
  pattern: LayerPattern;
  uid: string;
}> = ({ color, pattern, uid }) => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 26 26"
    aria-hidden="true"
    className="shrink-0 rounded-[6px]"
  >
    <rect
      x="0"
      y="0"
      width="26"
      height="26"
      rx="6"
      fill={`var(--cc-pigment-${color})`}
    />
    {pattern !== 'solid' && (
      <rect
        x="0"
        y="0"
        width="26"
        height="26"
        rx="6"
        fill={`url(#${uid}-sw-${pattern})`}
      />
    )}
    <rect
      x="0.5"
      y="0.5"
      width="25"
      height="25"
      rx="5.5"
      fill="none"
      stroke="var(--cc-ink)"
      strokeOpacity="0.14"
    />
  </svg>
);

export const FormulaControls: React.FC<FormulaControlsProps> = ({
  ingredients,
  guess,
  actual,
  revealed,
  locked,
  onNudge,
  onToggleLock,
  hoveredIndex,
  onHoverIndex,
}) => {
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/:/g, ''), [rawId]);

  const unlockedCount = useMemo(
    () =>
      ingredients.reduce((count, _, i) => count + (locked[i] ? 0 : 1), 0),
    [ingredients, locked],
  );

  const lockedSum = useMemo(
    () =>
      ingredients.reduce(
        (sum, _, i) => sum + (locked[i] ? (guess[i] ?? 0) : 0),
        0,
      ),
    [ingredients, locked, guess],
  );

  const maxAvailable = 100 - lockedSum;

  return (
    <div
      className="relative flex flex-col gap-2.5"
      role="list"
      aria-label="Formula ingredients"
    >
      <SwatchPatternDefs uid={uid} />

      {ingredients.map((ing, i) => {
        const currentPct = guess[i] ?? 0;
        const actualPct = actual?.[i];
        const isLocked = Boolean(locked[i]);
        const isHovered = hoveredIndex === i;

        const canDecrease = !isLocked && unlockedCount >= 2 && currentPct > 0;
        const canIncrease =
          !isLocked && unlockedCount >= 2 && currentPct < maxAvailable;
        const canToggleLock = isLocked || unlockedCount > 2;

        const deltaInfo =
          revealed && actualPct !== undefined
            ? getDeltaStyle(currentPct - actualPct)
            : null;

        return (
          <div
            key={ing.id}
            role="listitem"
            onMouseEnter={() => onHoverIndex(i)}
            onMouseLeave={() => onHoverIndex(null)}
            onFocus={() => onHoverIndex(i)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                onHoverIndex(null);
              }
            }}
            style={
              {
                '--stagger-i': i,
                backgroundColor: isHovered
                  ? 'var(--cc-surface-raised)'
                  : 'var(--cc-surface)',
                borderColor: isHovered
                  ? 'var(--cc-copper)'
                  : isLocked && !revealed
                    ? 'var(--cc-border-strong)'
                    : 'var(--cc-border)',
              } as React.CSSProperties
            }
            className="ui-stagger-item flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-[12px] border px-3 py-2.5 transition-[border-color,background-color] duration-150"
          >
            {/* Left: Swatch + Name + Descriptor */}
            <div className="flex min-w-[160px] flex-1 items-start gap-3">
              <div className="mt-0.5 shrink-0">
                <IngredientSwatch
                  color={ing.color}
                  pattern={ing.pattern}
                  uid={uid}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className="text-[14px] font-semibold leading-snug [overflow-wrap:anywhere] sm:text-[15px]"
                    style={{ color: 'var(--cc-ink)' }}
                  >
                    {ing.name}
                  </span>
                </div>
                <p
                  className="text-[12.5px] leading-snug [overflow-wrap:anywhere]"
                  style={{ color: 'var(--cc-muted)' }}
                >
                  {ing.descriptor}
                </p>
              </div>
            </div>

            {/* Right: Controls (before reveal) or Comparison + Delta (after reveal) */}
            {!revealed ? (
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onNudge(i, -1)}
                  disabled={!canDecrease}
                  aria-label={`Decrease ${ing.name} by 1%`}
                  className="ui-press flex h-11 w-11 items-center justify-center rounded-[10px] border transition-[background-color,border-color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--cc-surface-subtle)',
                    borderColor: 'var(--cc-border)',
                    color: 'var(--cc-ink)',
                  }}
                >
                  <Minus size={16} strokeWidth={1.75} aria-hidden="true" />
                </button>

                <span
                  className="font-mono-num min-w-[3.25rem] text-center text-[15px] font-semibold"
                  style={{ color: 'var(--cc-ink)' }}
                >
                  {currentPct}%
                </span>

                <button
                  type="button"
                  onClick={() => onNudge(i, 1)}
                  disabled={!canIncrease}
                  aria-label={`Increase ${ing.name} by 1%`}
                  className="ui-press flex h-11 w-11 items-center justify-center rounded-[10px] border transition-[background-color,border-color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--cc-surface-subtle)',
                    borderColor: 'var(--cc-border)',
                    color: 'var(--cc-ink)',
                  }}
                >
                  <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
                </button>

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
                  className="ui-press ml-0.5 flex h-11 w-11 items-center justify-center rounded-[10px] border transition-[background-color,border-color,color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{
                    backgroundColor: isLocked
                      ? 'var(--cc-copper-soft)'
                      : 'transparent',
                    borderColor: isLocked
                      ? 'var(--cc-copper)'
                      : 'var(--cc-border)',
                    color: isLocked ? 'var(--cc-copper)' : 'var(--cc-muted)',
                  }}
                >
                  {isLocked ? (
                    <Lock size={16} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Unlock size={16} strokeWidth={1.75} aria-hidden="true" />
                  )}
                </button>
              </div>
            ) : (
              <div className="ml-auto flex shrink-0 items-center gap-2.5">
                <div className="flex items-center gap-1.5 text-[13px]">
                  <span style={{ color: 'var(--cc-muted)' }}>Your</span>
                  <span
                    className="font-mono-num font-semibold"
                    style={{ color: 'var(--cc-ink-secondary)' }}
                  >
                    {currentPct}%
                  </span>
                  <ArrowRight
                    size={13}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    style={{ color: 'var(--cc-muted)' }}
                  />
                  <span style={{ color: 'var(--cc-muted)' }}>True</span>
                  <span
                    className="font-mono-num font-semibold"
                    style={{ color: 'var(--cc-ink)' }}
                  >
                    {actualPct ?? '—'}%
                  </span>
                </div>

                {deltaInfo && (
                  <span
                    className="ui-badge-pop font-mono-num inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: deltaInfo.bg,
                      color: deltaInfo.fg,
                    }}
                  >
                    {deltaInfo.isExact && (
                      <Check size={12} strokeWidth={2} aria-hidden="true" />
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
  );
};
