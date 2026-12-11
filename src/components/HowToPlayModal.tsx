import { useEffect, useId, useRef } from 'react';
import { FlaskConical, Lock, SlidersVertical, X } from 'lucide-react';

export interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm?: () => void;
}

const STEPS = [
  {
    title: 'Calibrate the Vessel',
    description:
      'Drag any liquid layer or copper caliper directly on the glass vessel to divide each specimen into its true percentages.',
    Icon: SlidersVertical,
  },
  {
    title: 'Lock Known Layers',
    description:
      'When you are confident in an ingredient, tap the pin icon on its layer to lock it. Further drags rebalance only the unlocked layers to keep 100%.',
    Icon: Lock,
  },
  {
    title: 'Pour & Reveal',
    description:
      'Submit your formula to pour the verified composition beside yours. Closer proportions earn up to 100 Purity per specimen (500 per edition).',
    Icon: FlaskConical,
  },
] as const;

export function HowToPlayModal({ open, onClose, onConfirm }: HowToPlayModalProps) {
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
          Every specimen is composed of 3 or 4 verified components summing to exactly 100%. Estimate their real-world balance across five domains daily.
        </p>

        {/* Accessible miniature SVG twin-vessel diagram */}
        <div className="mt-4 rounded-[14px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] p-4">
          <svg
            viewBox="0 0 320 96"
            className="mx-auto block h-auto w-full max-w-[320px]"
            role="img"
            aria-label="Diagram comparing your estimated vessel proportions against the true verified vessel proportions with dashed meniscus bridges"
          >
            {/* Left vessel: Your Mix */}
            <text
              x="76"
              y="14"
              textAnchor="middle"
              fill="var(--cc-ink-secondary)"
              fontSize="10"
              fontWeight="600"
            >
              Your Mix
            </text>
            <clipPath id="htp-left-vessel">
              <rect x="44" y="22" width="64" height="64" rx="10" />
            </clipPath>
            <g clipPath="url(#htp-left-vessel)">
              <rect x="44" y="22" width="64" height="26" fill="var(--cc-pigment-ochre)" />
              <rect x="44" y="48" width="64" height="20" fill="var(--cc-pigment-verdigris)" />
              <rect x="44" y="68" width="64" height="18" fill="var(--cc-pigment-cobalt)" />
            </g>
            <rect
              x="44"
              y="22"
              width="64"
              height="64"
              rx="10"
              fill="none"
              stroke="var(--cc-border-strong)"
              strokeWidth="1.5"
            />
            {/* Copper caliper handle */}
            <line x1="40" y1="48" x2="112" y2="48" stroke="var(--cc-copper)" strokeWidth="2" />
            <circle cx="112" cy="48" r="4" fill="var(--cc-copper)" />

            {/* Dashed meniscus bridges */}
            <line
              x1="116"
              y1="48"
              x2="208"
              y2="56"
              stroke="var(--cc-copper)"
              strokeWidth="1.25"
              strokeDasharray="3 3"
            />
            <line
              x1="112"
              y1="68"
              x2="208"
              y2="72"
              stroke="var(--cc-border-strong)"
              strokeWidth="1.25"
              strokeDasharray="3 3"
            />

            {/* Right vessel: True Mix */}
            <text
              x="244"
              y="14"
              textAnchor="middle"
              fill="var(--cc-ink-secondary)"
              fontSize="10"
              fontWeight="600"
            >
              True Mix
            </text>
            <clipPath id="htp-right-vessel">
              <rect x="212" y="22" width="64" height="64" rx="10" />
            </clipPath>
            <g clipPath="url(#htp-right-vessel)">
              <rect x="212" y="22" width="64" height="34" fill="var(--cc-pigment-ochre)" />
              <rect x="212" y="56" width="64" height="16" fill="var(--cc-pigment-verdigris)" />
              <rect x="212" y="72" width="64" height="14" fill="var(--cc-pigment-cobalt)" />
            </g>
            <rect
              x="212"
              y="22"
              width="64"
              height="64"
              rx="10"
              fill="none"
              stroke="var(--cc-primary)"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        {/* 3 concise steps */}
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
          className="ui-press mt-5 flex min-h-[46px] w-full items-center justify-center rounded-[12px] bg-[var(--cc-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--cc-primary-ink)] hover:bg-[var(--cc-primary-hover)]"
        >
          Start Pouring
        </button>
      </div>
    </dialog>
  );
}
