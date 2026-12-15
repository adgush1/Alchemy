import { useEffect, useId, useRef, useState } from 'react';
import {
  Check,
  ChevronsUpDown,
  FlaskConical,
  Lock,
  SlidersVertical,
  X,
} from 'lucide-react';
import { playTickSound } from '../lib/audio';

export interface HowToPlayModalProps {
  open: boolean;
  isPlaying?: boolean;
  muted?: boolean;
  onClose: () => void;
  onConfirm?: () => void;
}

const STEPS = [
  {
    title: 'Set your percentages',
    description:
      'Drag any copper handle or liquid layer up and down, tap − / + for 1% precision, or click any % to type a number directly. Layers always add up to 100%.',
    Icon: SlidersVertical,
  },
  {
    title: 'Lock what you know',
    description:
      'Confident in one ingredient? Tap its lock icon so further adjustments only rebalance the unlocked layers.',
    Icon: Lock,
  },
  {
    title: 'Pour & Reveal',
    description:
      'Submit your formula to pour the real composition beside yours. Closer proportions earn up to 100 Purity per specimen (500 per edition).',
    Icon: FlaskConical,
  },
] as const;

const MINI_TOP = 24;
const MINI_HEIGHT = 84;
const MINI_MIN_SPLIT = 15;
const MINI_MAX_SPLIT = 82;
const MINI_BOTTOM_PCT = 15;

function InteractiveMiniVessel({ muted }: { muted: boolean }) {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [splitPct, setSplitPct] = useState<number>(40);
  const [dragging, setDragging] = useState<boolean>(false);
  const [triedDrag, setTriedDrag] = useState<boolean>(false);

  const topPct = splitPct;
  const midPct = 100 - splitPct - MINI_BOTTOM_PCT;
  const handleY = MINI_TOP + (splitPct / 100) * MINI_HEIGHT;
  const secondSeamY =
    MINI_TOP + ((100 - MINI_BOTTOM_PCT) / 100) * MINI_HEIGHT;

  const updateFromClientY = (clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.height <= 0) return;
    const svgY = ((clientY - rect.top) / rect.height) * 124;
    const rawPct = Math.round(((svgY - MINI_TOP) / MINI_HEIGHT) * 100);
    const clamped = Math.max(MINI_MIN_SPLIT, Math.min(MINI_MAX_SPLIT, rawPct));
    setSplitPct((prev) => {
      if (prev !== clamped) {
        playTickSound(muted, clamped);
      }
      return clamped;
    });
    setTriedDrag(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? 5 : 2;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setTriedDrag(true);
      setSplitPct((prev) => {
        const next = Math.max(MINI_MIN_SPLIT, prev - step);
        if (next !== prev) playTickSound(muted, next);
        return next;
      });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setTriedDrag(true);
      setSplitPct((prev) => {
        const next = Math.min(MINI_MAX_SPLIT, prev + step);
        if (next !== prev) playTickSound(muted, next);
        return next;
      });
    }
  };

  return (
    <div className="mt-4 rounded-[14px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cc-ink)]">
          <ChevronsUpDown
            className="h-3.5 w-3.5 shrink-0 text-[var(--cc-copper)]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>Try dragging the copper handle</span>
        </span>
        {triedDrag ? (
          <span className="ui-badge-pop inline-flex items-center gap-1 rounded-full bg-[var(--cc-success-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--cc-success)]">
            <Check className="h-3 w-3 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span>Got it</span>
          </span>
        ) : (
          <span className="font-mono-num text-[11px] text-[var(--cc-muted)]">
            Interactive preview
          </span>
        )}
      </div>

      <svg
        ref={svgRef}
        viewBox="0 0 340 124"
        className="mx-auto block h-auto w-full max-w-[340px] select-none overflow-visible"
        role="group"
        aria-label="Interactive example comparing your adjustable mix against the true mix"
      >
        <defs>
          <clipPath id={`${uid}-left`}>
            <rect x="44" y={MINI_TOP} width="76" height={MINI_HEIGHT} rx="10" />
          </clipPath>
          <clipPath id={`${uid}-right`}>
            <rect x="220" y={MINI_TOP} width="76" height={MINI_HEIGHT} rx="10" />
          </clipPath>
        </defs>

        {/* Left Vessel: Your Mix (Interactive) */}
        <text
          x="82"
          y="14"
          textAnchor="middle"
          fill="var(--cc-ink-secondary)"
          fontSize="10.5"
          fontWeight="600"
        >
          Your Mix
        </text>

        <g clipPath={`url(#${uid}-left)`}>
          <rect
            x="44"
            y={MINI_TOP}
            width="76"
            height={handleY - MINI_TOP}
            fill="var(--cc-pigment-ochre)"
          />
          <rect
            x="44"
            y={handleY}
            width="76"
            height={secondSeamY - handleY}
            fill="var(--cc-pigment-verdigris)"
          />
          <rect
            x="44"
            y={secondSeamY}
            width="76"
            height={MINI_TOP + MINI_HEIGHT - secondSeamY}
            fill="var(--cc-pigment-cobalt)"
          />
          {/* Layer percentage readouts */}
          <text
            x="82"
            y={MINI_TOP + (handleY - MINI_TOP) / 2 + 4}
            textAnchor="middle"
            fill="var(--cc-pigment-ochre-ink)"
            fontSize="10.5"
            fontWeight="600"
            className="font-mono-num pointer-events-none"
          >
            {topPct}%
          </text>
          {midPct >= 14 && (
            <text
              x="82"
              y={handleY + (secondSeamY - handleY) / 2 + 4}
              textAnchor="middle"
              fill="var(--cc-pigment-verdigris-ink)"
              fontSize="10.5"
              fontWeight="600"
              className="font-mono-num pointer-events-none"
            >
              {midPct}%
            </text>
          )}
          <text
            x="82"
            y={secondSeamY + (MINI_TOP + MINI_HEIGHT - secondSeamY) / 2 + 3.5}
            textAnchor="middle"
            fill="var(--cc-pigment-cobalt-ink)"
            fontSize="9.5"
            fontWeight="600"
            className="font-mono-num pointer-events-none"
          >
            {MINI_BOTTOM_PCT}%
          </text>
          <line
            x1="44"
            y1={handleY}
            x2="120"
            y2={handleY}
            stroke="var(--cc-copper)"
            strokeWidth="2"
          />
          <line
            x1="44"
            y1={secondSeamY}
            x2="120"
            y2={secondSeamY}
            stroke="rgba(20, 18, 16, 0.3)"
            strokeWidth="1"
          />
        </g>

        <rect
          x="44"
          y={MINI_TOP}
          width="76"
          height={MINI_HEIGHT}
          rx="10"
          fill="none"
          stroke="var(--cc-border-strong)"
          strokeWidth="1.5"
          pointerEvents="none"
        />

        {/* Interactive copper handle + full-width seam drag zone */}
        <g
          role="slider"
          tabIndex={0}
          aria-label="Try dragging the sample percentage handle up or down"
          aria-valuemin={MINI_MIN_SPLIT}
          aria-valuemax={MINI_MAX_SPLIT}
          aria-valuenow={splitPct}
          aria-valuetext={`Top layer ${topPct}%, middle layer ${midPct}%`}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            updateFromClientY(e.clientY);
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            updateFromClientY(e.clientY);
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          onKeyDown={handleKeyDown}
          className={
            dragging
              ? 'cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cc-copper)]'
              : 'cursor-grab focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cc-copper)]'
          }
          style={{ touchAction: 'none' }}
        >
          {/* Generous invisible hit area across seam & thumb */}
          <rect
            x="44"
            y={handleY - 14}
            width="106"
            height="28"
            fill="transparent"
          />
          <line
            x1="120"
            y1={handleY}
            x2="128"
            y2={handleY}
            stroke="var(--cc-copper)"
            strokeWidth="1.75"
          />
          <rect
            x="126"
            y={handleY - 11}
            width="20"
            height="22"
            rx="6"
            fill="var(--cc-copper)"
            stroke="var(--cc-surface)"
            strokeWidth="1.5"
          />
          {/* Up/down chevrons inside mini thumb */}
          <path
            d={`M 133 ${handleY - 2.5} L 136 ${handleY - 6} L 139 ${handleY - 2.5} M 133 ${handleY + 2.5} L 136 ${handleY + 6} L 139 ${handleY + 2.5}`}
            fill="none"
            stroke="var(--cc-primary-ink)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Dashed comparison bridges */}
        <line
          x1="150"
          y1={handleY}
          x2="216"
          y2={MINI_TOP + 0.62 * MINI_HEIGHT}
          stroke="var(--cc-copper)"
          strokeWidth="1.25"
          strokeDasharray="3 3"
        />
        <line
          x1="124"
          y1={secondSeamY}
          x2="216"
          y2={MINI_TOP + 0.85 * MINI_HEIGHT}
          stroke="var(--cc-border-strong)"
          strokeWidth="1.25"
          strokeDasharray="3 3"
        />

        {/* Right Vessel: True Mix */}
        <text
          x="258"
          y="14"
          textAnchor="middle"
          fill="var(--cc-primary)"
          fontSize="10.5"
          fontWeight="600"
        >
          True Mix
        </text>
        <g clipPath={`url(#${uid}-right)`}>
          <rect
            x="220"
            y={MINI_TOP}
            width="76"
            height={0.62 * MINI_HEIGHT}
            fill="var(--cc-pigment-ochre)"
          />
          <rect
            x="220"
            y={MINI_TOP + 0.62 * MINI_HEIGHT}
            width="76"
            height={0.23 * MINI_HEIGHT}
            fill="var(--cc-pigment-verdigris)"
          />
          <rect
            x="220"
            y={MINI_TOP + 0.85 * MINI_HEIGHT}
            width="76"
            height={0.15 * MINI_HEIGHT}
            fill="var(--cc-pigment-cobalt)"
          />
          <text
            x="258"
            y={MINI_TOP + 0.31 * MINI_HEIGHT + 4}
            textAnchor="middle"
            fill="var(--cc-pigment-ochre-ink)"
            fontSize="10.5"
            fontWeight="600"
            className="font-mono-num"
          >
            62%
          </text>
          <text
            x="258"
            y={MINI_TOP + 0.735 * MINI_HEIGHT + 4}
            textAnchor="middle"
            fill="var(--cc-pigment-verdigris-ink)"
            fontSize="10"
            fontWeight="600"
            className="font-mono-num"
          >
            23%
          </text>
          <text
            x="258"
            y={MINI_TOP + 0.925 * MINI_HEIGHT + 3.5}
            textAnchor="middle"
            fill="var(--cc-pigment-cobalt-ink)"
            fontSize="9.5"
            fontWeight="600"
            className="font-mono-num"
          >
            15%
          </text>
        </g>
        <rect
          x="220"
          y={MINI_TOP}
          width="76"
          height={MINI_HEIGHT}
          rx="10"
          fill="none"
          stroke="var(--cc-primary)"
          strokeWidth="1.5"
          pointerEvents="none"
        />
      </svg>
    </div>
  );
}

export function HowToPlayModal({
  open,
  isPlaying = false,
  muted = false,
  onClose,
  onConfirm,
}: HowToPlayModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      document.body.style.overflow = 'hidden';
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
      document.body.style.overflow = '';
      previousFocusRef.current?.focus();
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-auto max-h-[90dvh] w-full max-w-[min(520px,calc(100vw-2rem))] overflow-visible border-0 bg-transparent p-0 text-[var(--cc-ink)] [&::backdrop]:bg-[oklch(12%_0.015_250/0.55)] [&::backdrop]:backdrop-blur-[2px]"
    >
      <div className="ui-dialog-enter max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[20px] border border-[var(--cc-border)] bg-[var(--cc-surface)] p-5 shadow-[var(--cc-shadow-modal)] sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2
            id={titleId}
            className="font-display text-2xl font-medium text-[var(--cc-ink)]"
          >
            How to Concoct
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close instructions"
            className="ui-press hit-target-44 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] text-[var(--cc-ink-secondary)] hover:text-[var(--cc-ink)]"
          >
            <X className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 max-w-prose text-sm leading-relaxed text-[var(--cc-ink-secondary)] [text-wrap:pretty]">
          Each specimen is made of 3 or 4 real-world components adding up to 100%. Estimate their true proportions across five specimens daily.
        </p>

        {/* Hands-on interactive miniature vessel demo */}
        <InteractiveMiniVessel muted={muted} />

        {/* 3 plain-language steps */}
        <ol className="mt-4 space-y-3">
          {STEPS.map(({ title, description, Icon }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] text-[var(--cc-primary)]">
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[var(--cc-ink)]">
                  {title}
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--cc-ink-secondary)] [text-wrap:pretty]">
                  {description}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-5 rounded-[12px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-4 py-3 text-xs leading-relaxed text-[var(--cc-ink-secondary)]">
          <span className="font-semibold text-[var(--cc-ink)]">Purity Scoring:</span>{' '}
          Each specimen starts at <span className="font-mono-num font-semibold text-[var(--cc-ink)]">100</span> and deducts points based on total percentage error across ingredients. Five rounds form one Daily Edition (<span className="font-mono-num font-semibold text-[var(--cc-ink)]">500</span> max).
        </div>

        <button
          type="button"
          onClick={onConfirm ?? onClose}
          className="cc-key-primary mt-5 flex min-h-[48px] w-full items-center justify-center rounded-[10px] px-5 py-2.5 text-sm font-semibold"
        >
          {isPlaying ? 'Back to Specimen' : 'Start Daily Concoct'}
        </button>
      </div>
    </dialog>
  );
}
