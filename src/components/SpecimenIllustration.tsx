import React from 'react';
import type { SpecimenIllustrationId } from '../types/game';

export interface SpecimenIllustrationProps {
  id: SpecimenIllustrationId;
  size?: number;
  className?: string;
}

const STROKE_PROPS = {
  stroke: 'var(--cc-ink)',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

const ILLUSTRATIONS: Record<SpecimenIllustrationId, () => React.ReactNode> = {
  'house-budget': () => (
    <g {...STROKE_PROPS}>
      <path
        d="M44 13h6v10"
        fill="var(--cc-pigment-cinnabar)"
      />
      <path
        d="M14 30v22a2 2 0 0 0 2 2h32a2 2 0 0 0 2-2V30"
        fill="var(--cc-pigment-ochre)"
      />
      <path
        d="M9 32 32 13l23 19"
        fill="var(--cc-pigment-cinnabar)"
      />
      <path
        d="M27 54V39a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v15"
        fill="var(--cc-pigment-verdigris)"
      />
      <rect
        x="18"
        y="35"
        width="6"
        height="7"
        rx="1"
        fill="var(--cc-surface-subtle)"
      />
      <rect
        x="40"
        y="35"
        width="6"
        height="7"
        rx="1"
        fill="var(--cc-surface-subtle)"
      />
      <circle cx="32" cy="24" r="3" fill="var(--cc-surface-subtle)" />
    </g>
  ),

  burger: () => (
    <g {...STROKE_PROPS}>
      <path
        d="M12 29c0-10 9-16 20-16s20 6 20 16H12Z"
        fill="var(--cc-pigment-amber)"
      />
      <path
        d="M10 33c3-2 6 2 9 0s6-2 9 0 6 2 9 0 6-2 9 0 5 2 8 0"
        fill="none"
        stroke="var(--cc-pigment-verdigris)"
        strokeWidth="3.2"
      />
      <path
        d="M10 33c3-2 6 2 9 0s6-2 9 0 6 2 9 0 6-2 9 0 5 2 8 0"
        fill="none"
      />
      <rect
        x="11"
        y="37"
        width="42"
        height="7"
        rx="3.5"
        fill="var(--cc-pigment-cinnabar)"
      />
      <path
        d="M18 37h28l-6 5-5-3-5 3-12-5Z"
        fill="var(--cc-pigment-ochre)"
      />
      <path
        d="M13 44h38v3a6 6 0 0 1-6 6H19a6 6 0 0 1-6-6v-3Z"
        fill="var(--cc-pigment-amber)"
      />
      <circle cx="24" cy="20" r="0.9" fill="var(--cc-surface-subtle)" />
      <circle cx="32" cy="18" r="0.9" fill="var(--cc-surface-subtle)" />
      <circle cx="40" cy="21" r="0.9" fill="var(--cc-surface-subtle)" />
      <circle cx="28" cy="24" r="0.9" fill="var(--cc-surface-subtle)" />
    </g>
  ),

  'clock-day': () => (
    <g {...STROKE_PROPS}>
      <path d="M27 9h10M32 9v4" fill="none" />
      <circle cx="32" cy="34" r="21" fill="var(--cc-pigment-ochre)" />
      <circle cx="32" cy="34" r="16.5" fill="var(--cc-surface-subtle)" />
      <path d="M32 20v2.5M32 45.5V48M18 34h2.5M43.5 34H46" fill="none" />
      <path
        d="M32 34V24M32 34l7.5 4.5"
        stroke="var(--cc-pigment-cobalt)"
        strokeWidth="2.1"
      />
      <circle cx="32" cy="34" r="2.2" fill="var(--cc-pigment-cinnabar)" />
    </g>
  ),

  car: () => (
    <g {...STROKE_PROPS}>
      <path
        d="M18 31 23 20a3 3 0 0 1 2.7-1.7h14.6a3 3 0 0 1 2.7 1.7l5 11"
        fill="var(--cc-surface-subtle)"
      />
      <path d="M32 18.3V31" fill="none" />
      <path
        d="M9 36a5 5 0 0 1 5-5h35a6 6 0 0 1 6 6v6a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2v-7Z"
        fill="var(--cc-pigment-cobalt)"
      />
      <rect
        x="50"
        y="34"
        width="4"
        height="4"
        rx="1.2"
        fill="var(--cc-pigment-ochre)"
      />
      <circle cx="20" cy="45" r="6" fill="var(--cc-pigment-slate)" />
      <circle cx="20" cy="45" r="2.3" fill="var(--cc-surface-subtle)" />
      <circle cx="44" cy="45" r="6" fill="var(--cc-pigment-slate)" />
      <circle cx="44" cy="45" r="2.3" fill="var(--cc-surface-subtle)" />
    </g>
  ),

  'earth-globe': () => (
    <g {...STROKE_PROPS}>
      <circle cx="32" cy="29" r="16" fill="var(--cc-pigment-cobalt)" />
      <path
        d="M22 20c3-2 7-1 8 2s-3 5-2 8 4 3 3 6-4 4-7 2-3-7-2-10-2-6 0-8Z"
        fill="var(--cc-pigment-verdigris)"
      />
      <path
        d="M38 18c4 2 7 6 7 10-3 1-5-1-7 1s0 6-3 7c-2 0-2-3-1-6s1-9 4-12Z"
        fill="var(--cc-pigment-verdigris)"
      />
      <path
        d="M21 12a20 20 0 0 1 23 33"
        fill="none"
        stroke="var(--cc-pigment-ochre)"
        strokeWidth="2.2"
      />
      <path d="M32 45v8M22 53h20" fill="none" />
    </g>
  ),

  sneaker: () => (
    <g {...STROKE_PROPS}>
      <path
        d="M11 39h42v5a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3v-5Z"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M12 39V22l7 4c3 1.5 6 1 8-2l12 10c4 2 10 1 13 5H12Z"
        fill="var(--cc-pigment-cobalt)"
      />
      <path
        d="M42 35c4 0 8 1.2 10 4H39c0-2.2 1.4-4 3-4Z"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M18 39c0-5 4-9 9-9l4 9H18Z"
        fill="var(--cc-pigment-cinnabar)"
      />
      <path d="M29 27l3-2M32 30l3-2M35 33l3-2" fill="none" />
    </g>
  ),

  'nutella-jar': () => (
    <g {...STROKE_PROPS}>
      <rect
        x="20"
        y="11"
        width="24"
        height="7"
        rx="2"
        fill="var(--cc-surface-subtle)"
      />
      <path d="M25 11v7M32 11v7M39 11v7" fill="none" />
      <path
        d="M22 18h20l4 6v25a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V24l4-6Z"
        fill="var(--cc-pigment-amber)"
      />
      <rect
        x="21"
        y="27"
        width="22"
        height="18"
        rx="2"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M26 36c2-3 10-3 12 0-2 3-10 3-12 0Z"
        fill="var(--cc-pigment-cinnabar)"
      />
      <path
        d="M21 22v5"
        fill="none"
        stroke="var(--cc-surface-subtle)"
        strokeWidth="1.5"
      />
    </g>
  ),

  lightbulb: () => (
    <g {...STROKE_PROPS}>
      <path d="M32 6v4M14 14l3 3M50 14l-3 3M9 28h4M51 28h4" fill="none" />
      <path
        d="M22 28a10 10 0 1 1 20 0c0 4.2-2.8 7-4.5 10.5-.4.8-.8 1.5-1 2.5h-9c-.2-1-.6-1.7-1-2.5C24.8 35 22 32.2 22 28Z"
        fill="var(--cc-pigment-ochre)"
      />
      <path
        d="M27 25c0-3 2-5 5-5"
        fill="none"
        stroke="var(--cc-surface-subtle)"
      />
      <path d="M29 41v-7l3-3 3 3v7" fill="none" />
      <rect
        x="26.5"
        y="41"
        width="11"
        height="8"
        rx="2"
        fill="var(--cc-pigment-slate)"
      />
      <path d="M27 45h10M29 49v3a3 3 0 0 0 6 0v-3" fill="none" />
    </g>
  ),

  'trash-bin': () => (
    <g {...STROKE_PROPS}>
      <path d="M16 18h-4a2 2 0 0 0-2 2v3" fill="none" />
      <path d="M27 13v-2.5a1.5 1.5 0 0 1 1.5-1.5h8a1.5 1.5 0 0 1 1.5 1.5V13" fill="none" />
      <rect
        x="15"
        y="13"
        width="35"
        height="6"
        rx="2.5"
        fill="var(--cc-pigment-slate)"
      />
      <path
        d="M18 19h29l-3 31a3 3 0 0 1-3 3H23a3 3 0 0 1-3-3l-2-31Z"
        fill="var(--cc-pigment-slate)"
      />
      <path
        d="M21 24h23"
        fill="none"
        stroke="var(--cc-surface-subtle)"
        strokeOpacity="0.6"
      />
      <path d="M27 28v19M33 28v19M39 28v19" fill="none" />
      <circle cx="21" cy="52" r="5" fill="var(--cc-ink)" />
      <circle
        cx="21"
        cy="52"
        r="1.8"
        fill="var(--cc-surface-subtle)"
        stroke="none"
      />
    </g>
  ),

  'water-drop': () => (
    <g {...STROKE_PROPS}>
      <path
        d="M32 10C24 21 16 30 16 39a16 16 0 0 0 32 0c0-9-8-18-16-29Z"
        fill="var(--cc-pigment-cobalt)"
      />
      <path
        d="M23 39a9 9 0 0 0 7 8.7"
        fill="none"
        stroke="var(--cc-surface-subtle)"
        strokeWidth="2"
      />
      <circle cx="48" cy="21" r="2.5" fill="var(--cc-pigment-verdigris)" />
      <circle cx="15" cy="18" r="1.8" fill="var(--cc-surface-subtle)" />
    </g>
  ),

  'coffee-cup': () => (
    <g {...STROKE_PROPS}>
      <path d="M24 14c0-2 2-3 2-5M32 13c0-2 2-3 2-5M40 14c0-2 2-3 2-5" fill="none" />
      <path
        d="M44 26h5a5 5 0 0 1 0 10h-5"
        fill="none"
        strokeWidth="2"
      />
      <path
        d="M16 22h28v14a12 12 0 0 1-12 12h-4a12 12 0 0 1-12-12V22Z"
        fill="var(--cc-surface-subtle)"
      />
      <ellipse cx="30" cy="22" rx="14" ry="3.5" fill="var(--cc-pigment-amber)" />
      <path
        d="M11 49h38c-2 3-7 5-19 5s-17-2-19-5Z"
        fill="var(--cc-pigment-ochre)"
      />
    </g>
  ),

  'pizza-slice': () => (
    <g {...STROKE_PROPS}>
      <path
        d="M13 21c12-7 26-7 38 0l-3 5c-10-5-22-5-32 0l-3-5Z"
        fill="var(--cc-pigment-amber)"
      />
      <path
        d="M16 26c10-5 22-5 32 0L32 54 16 26Z"
        fill="var(--cc-pigment-ochre)"
      />
      <circle cx="29" cy="33" r="3.5" fill="var(--cc-pigment-cinnabar)" />
      <circle cx="38" cy="36" r="3" fill="var(--cc-pigment-cinnabar)" />
      <circle cx="31" cy="44" r="2.8" fill="var(--cc-pigment-cinnabar)" />
      <path
        d="M23 37c1.5-1.5 3.5-1.5 4 0-.5 1.5-2.5 1.5-4 0Z"
        fill="var(--cc-pigment-verdigris)"
      />
    </g>
  ),

  hourglass: () => (
    <g {...STROKE_PROPS}>
      <rect
        x="17"
        y="10"
        width="30"
        height="4.5"
        rx="1.5"
        fill="var(--cc-pigment-ochre)"
      />
      <rect
        x="17"
        y="49.5"
        width="30"
        height="4.5"
        rx="1.5"
        fill="var(--cc-pigment-ochre)"
      />
      <path d="M20 14.5v35M44 14.5v35" fill="none" />
      <path
        d="M23 14.5h18c0 8-5 13-9 17.5 4 4.5 9 9.5 9 17.5H23c0-8 5-13 9-17.5-4-4.5-9-9.5-9-17.5Z"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M25.5 22h13c-1.5 4-4 7-6.5 9.5C29.5 29 27 26 25.5 22Z"
        fill="var(--cc-pigment-amber)"
      />
      <path
        d="M24 49.5c2-4.5 5-7 8-7s6 2.5 8 7H24Z"
        fill="var(--cc-pigment-amber)"
      />
      <path d="M32 33v9" fill="none" strokeDasharray="1.5 2" />
    </g>
  ),

  'gold-ring': () => (
    <g {...STROKE_PROPS}>
      <path d="M32 8v5M26 11l2 2M38 11l-2 2" fill="none" />
      <path
        d="M32 16a18 18 0 1 0 0 36 18 18 0 0 0 0-36Zm0 7.5a10.5 10.5 0 1 1 0 21 10.5 10.5 0 0 1 0-21Z"
        fill="var(--cc-pigment-ochre)"
        fillRule="evenodd"
      />
      <path
        d="M20 24c3-3.5 7.5-5.5 12-5.5"
        fill="none"
        stroke="var(--cc-surface-subtle)"
      />
      <path
        d="M27 15h10l-2.5 5.5h-5L27 15Z"
        fill="var(--cc-pigment-amber)"
      />
    </g>
  ),

  'people-globe': () => (
    <g {...STROKE_PROPS}>
      <circle cx="32" cy="24" r="14" fill="var(--cc-pigment-cobalt)" />
      <path
        d="M23 19c3-1 6 1 5 4s-3 3-2 6h-5c-1-3 0-7 2-10Z"
        fill="var(--cc-pigment-verdigris)"
      />
      <path
        d="M36 16c4 1 7 4 7 8-2 1-4 0-5 2s-2 2-4 1c0-3 0-8 2-11Z"
        fill="var(--cc-pigment-verdigris)"
      />
      <circle cx="17" cy="41" r="4" fill="var(--cc-pigment-ochre)" />
      <path
        d="M10 53a7 7 0 0 1 14 0H10Z"
        fill="var(--cc-pigment-ochre)"
      />
      <circle cx="47" cy="41" r="4" fill="var(--cc-pigment-cinnabar)" />
      <path
        d="M40 53a7 7 0 0 1 14 0H40Z"
        fill="var(--cc-pigment-cinnabar)"
      />
      <circle cx="32" cy="39" r="4.5" fill="var(--cc-surface-subtle)" />
      <path
        d="M23 53a9 9 0 0 1 18 0H23Z"
        fill="var(--cc-surface-subtle)"
      />
    </g>
  ),

  avocado: () => (
    <g {...STROKE_PROPS}>
      <path
        d="M32 10c6 0 11 10 14 19 3 9-1 25-14 25S15 38 18 29c3-9 8-19 14-19Z"
        fill="var(--cc-pigment-verdigris)"
      />
      <path
        d="M32 14c4.5 0 8 8 10.5 16 2.5 8-.5 20-10.5 20s-13-12-10.5-20C24 22 27.5 14 32 14Z"
        fill="var(--cc-pigment-ochre)"
      />
      <circle cx="32" cy="38" r="7.5" fill="var(--cc-pigment-amber)" />
      <path
        d="M29 35a4 4 0 0 1 4-1"
        fill="none"
        stroke="var(--cc-surface-subtle)"
      />
    </g>
  ),

  'oreo-cookie': () => (
    <g {...STROKE_PROPS}>
      <ellipse cx="32" cy="43" rx="20" ry="7" fill="var(--cc-pigment-slate)" />
      <path
        d="M12 33v4c0 3.9 9 7 20 7s20-3.1 20-7v-4H12Z"
        fill="var(--cc-surface-subtle)"
      />
      <ellipse cx="32" cy="31" rx="20" ry="7" fill="var(--cc-surface-subtle)" />
      <ellipse cx="32" cy="24" rx="20" ry="7" fill="var(--cc-pigment-slate)" />
      <ellipse
        cx="32"
        cy="24"
        rx="13"
        ry="4"
        fill="none"
        stroke="var(--cc-surface-subtle)"
        strokeDasharray="1.5 2.5"
      />
      <path d="M27 24h10" fill="none" stroke="var(--cc-surface-subtle)" />
    </g>
  ),

  egg: () => (
    <g {...STROKE_PROPS}>
      <path
        d="M25 11c7 0 14 13 14 24 0 8-6 13-14 13s-14-5-14-13c0-11 7-24 14-24Z"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M29 42c0-7 7-11 14-11s13 4 13 11c0 6-6 11-13.5 11S29 48 29 42Z"
        fill="var(--cc-surface-subtle)"
      />
      <circle cx="42.5" cy="41.5" r="6" fill="var(--cc-pigment-ochre)" />
      <path
        d="M40 39a3 3 0 0 1 3-1"
        fill="none"
        stroke="var(--cc-surface-subtle)"
      />
    </g>
  ),

  watermelon: () => (
    <g {...STROKE_PROPS}>
      <path
        d="M10 34a24 24 0 0 0 44 0l-4-2a20 20 0 0 1-36 0l-4 2Z"
        fill="var(--cc-pigment-verdigris)"
      />
      <path
        d="M14 32a20 20 0 0 0 36 0l-3.5-1.5a16.5 16.5 0 0 1-29 0L14 32Z"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M14 27h36a18 18 0 0 1-36 0Z"
        fill="var(--cc-pigment-cinnabar)"
      />
      <circle cx="25" cy="33" r="1.1" fill="var(--cc-ink)" />
      <circle cx="32" cy="36" r="1.1" fill="var(--cc-ink)" />
      <circle cx="39" cy="33" r="1.1" fill="var(--cc-ink)" />
      <circle cx="32" cy="30" r="1.1" fill="var(--cc-ink)" />
    </g>
  ),

  banana: () => (
    <g {...STROKE_PROPS}>
      <path
        d="M46 13c3 11-1 26-14 33-9 5-17 4-21 1 6-1 13-5 19-13 6-8 9-16 11-21h5Z"
        fill="var(--cc-pigment-amber)"
      />
      <path
        d="M48 16c3 12-2 27-16 34-9 4-17 3-20-1 7-1 14-5 20-13 6-8 9-16 12-21l4 1Z"
        fill="var(--cc-pigment-ochre)"
      />
      <path d="M44 12h4v4h-4z" fill="var(--cc-ink)" />
      <path
        d="M21 46c7-3 14-9 19-18"
        fill="none"
        stroke="var(--cc-surface-subtle)"
        strokeWidth="1.4"
      />
    </g>
  ),

  'soda-can': () => (
    <g {...STROKE_PROPS}>
      <path
        d="M21 14h22l2 4v30l-2 4H21l-2-4V18l2-4Z"
        fill="var(--cc-pigment-cinnabar)"
      />
      <path
        d="M19 18h26M19 48h26"
        fill="none"
      />
      <path
        d="M21 14h22l2 4H19l2-4Z"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M19 31c7-5 19 5 26 0v7c-7 5-19-5-26 0v-7Z"
        fill="var(--cc-pigment-cobalt)"
      />
      <path d="M29 11l5 3" fill="none" />
      <circle cx="48" cy="13" r="1.5" fill="var(--cc-surface-subtle)" />
      <circle cx="51" cy="19" r="1.2" fill="var(--cc-surface-subtle)" />
    </g>
  ),

  fries: () => (
    <g {...STROKE_PROPS}>
      <rect x="19" y="13" width="5" height="22" rx="1.5" fill="var(--cc-pigment-ochre)" />
      <rect x="26" y="10" width="5" height="24" rx="1.5" fill="var(--cc-pigment-amber)" />
      <rect x="33" y="11" width="5" height="23" rx="1.5" fill="var(--cc-pigment-ochre)" />
      <rect x="40" y="15" width="5" height="20" rx="1.5" fill="var(--cc-pigment-amber)" />
      <path
        d="M16 26c4 4 28 4 32 0l-4 27H20l-4-27Z"
        fill="var(--cc-pigment-cinnabar)"
      />
      <circle cx="32" cy="40" r="4.5" fill="var(--cc-pigment-ochre)" />
    </g>
  ),

  'chocolate-bar': () => (
    <g {...STROKE_PROPS}>
      <rect
        x="18"
        y="10"
        width="28"
        height="26"
        rx="2"
        fill="var(--cc-pigment-amber)"
      />
      <path d="M32 10v20M18 20h28" fill="none" />
      <path
        d="M17 28l30-4v27a2 2 0 0 1-2 2H19a2 2 0 0 1-2-2V28Z"
        fill="var(--cc-pigment-cobalt)"
      />
      <path
        d="M17 28l12 3-12 4v-7Z"
        fill="var(--cc-surface-subtle)"
      />
      <rect
        x="24"
        y="36"
        width="16"
        height="9"
        rx="1.5"
        fill="var(--cc-pigment-ochre)"
      />
    </g>
  ),

  'peanut-jar': () => (
    <g {...STROKE_PROPS}>
      <rect
        x="21"
        y="10"
        width="22"
        height="6.5"
        rx="2"
        fill="var(--cc-pigment-cinnabar)"
      />
      <path
        d="M23 16.5h18l3 5.5v26a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V22l3-5.5Z"
        fill="var(--cc-pigment-amber)"
      />
      <rect
        x="22"
        y="25"
        width="20"
        height="20"
        rx="2"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M28 33c0-2.5 2-4 4-4s4 1.5 4 4c0 1-.4 1.6-1 2 .6.4 1 1 1 2 0 2.5-2 4-4 4s-4-1.5-4-4c0-1 .4-1.6 1-2-.6-.4-1-1-1-2Z"
        fill="var(--cc-pigment-ochre)"
      />
    </g>
  ),

  ticket: () => (
    <g {...STROKE_PROPS}>
      <path
        d="M11 21h42v7a4 4 0 0 0 0 8v7H11v-7a4 4 0 0 0 0-8v-7Z"
        fill="var(--cc-pigment-ochre)"
      />
      <rect
        x="17"
        y="25"
        width="22"
        height="14"
        rx="1.5"
        fill="var(--cc-surface-subtle)"
      />
      <path d="M43 21v22" fill="none" strokeDasharray="2.5 2.5" />
      <path
        d="M28 28l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4L28 28Z"
        fill="var(--cc-pigment-cinnabar)"
      />
    </g>
  ),

  airplane: () => (
    <g {...STROKE_PROPS}>
      <path
        d="M12 29l4-10h5l4 10"
        fill="var(--cc-pigment-cobalt)"
      />
      <path
        d="M12 31h32c6 0 11 2.2 11 4.5S50 40 44 40H14l-4-5 2-4Z"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M27 36l-9 13h6l13-13"
        fill="var(--cc-pigment-cobalt)"
      />
      <path
        d="M28 31l-4-8h4l8 8"
        fill="var(--cc-pigment-cinnabar)"
      />
      <path d="M24 35h18" fill="none" strokeDasharray="1.5 3" />
    </g>
  ),

  'wedding-rings': () => (
    <g {...STROKE_PROPS}>
      <path d="M32 11v4M26 13l2 2M38 13l-2 2" fill="none" />
      <circle
        cx="25"
        cy="35"
        r="13"
        fill="none"
        stroke="var(--cc-pigment-ochre)"
        strokeWidth="5"
      />
      <circle cx="25" cy="35" r="15.5" fill="none" />
      <circle cx="25" cy="35" r="10.5" fill="none" />
      <circle
        cx="39"
        cy="35"
        r="13"
        fill="none"
        stroke="var(--cc-pigment-amber)"
        strokeWidth="5"
      />
      <circle cx="39" cy="35" r="15.5" fill="none" />
      <circle cx="39" cy="35" r="10.5" fill="none" />
    </g>
  ),

  'tax-ledger': () => (
    <g {...STROKE_PROPS}>
      <rect
        x="15"
        y="12"
        width="34"
        height="42"
        rx="3"
        fill="var(--cc-pigment-cobalt)"
      />
      <rect
        x="19"
        y="16"
        width="26"
        height="34"
        rx="1.5"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M23 24h18M23 31h10M23 38h18M37 31h4"
        fill="none"
      />
      <rect
        x="26"
        y="9"
        width="12"
        height="6"
        rx="1.5"
        fill="var(--cc-pigment-ochre)"
      />
      <circle cx="39" cy="43" r="4.5" fill="var(--cc-pigment-cinnabar)" />
    </g>
  ),

  smartphone: () => (
    <g {...STROKE_PROPS}>
      <rect
        x="19"
        y="9"
        width="26"
        height="46"
        rx="4.5"
        fill="var(--cc-pigment-slate)"
      />
      <rect
        x="22"
        y="14"
        width="20"
        height="34"
        rx="2"
        fill="var(--cc-surface-subtle)"
      />
      <rect
        x="25"
        y="25"
        width="4"
        height="16"
        rx="1"
        fill="var(--cc-pigment-verdigris)"
      />
      <rect
        x="31"
        y="20"
        width="4"
        height="21"
        rx="1"
        fill="var(--cc-pigment-ochre)"
      />
      <rect
        x="37"
        y="29"
        width="4"
        height="12"
        rx="1"
        fill="var(--cc-pigment-cobalt)"
      />
      <path d="M29 11.5h6M30 51.5h4" fill="none" />
    </g>
  ),

  'dollar-bill': () => (
    <g {...STROKE_PROPS}>
      <path
        d="M10 21c7-2 15 2 22 0s15-2 22 0v22c-7-2-15 2-22 0s-15-2-22 0V21Z"
        fill="var(--cc-pigment-verdigris)"
      />
      <path
        d="M14 25c6-1.5 12 1.5 18 0s12-1.5 18 0v14c-6-1.5-12 1.5-18 0s-12-1.5-18 0V25Z"
        fill="none"
      />
      <circle cx="32" cy="32" r="7" fill="var(--cc-surface-subtle)" />
      <path
        d="M32 27v10M34.5 29.2c-1-1-4.5-1-4.5.8 0 2 5 1.8 5 4 0 1.8-3.8 2-5 .8"
        fill="none"
      />
    </g>
  ),

  jeans: () => (
    <g {...STROKE_PROPS}>
      <path
        d="M19 11h26l2 14 2 28H36l-4-21-4 21H15l2-28 2-14Z"
        fill="var(--cc-pigment-cobalt)"
      />
      <path
        d="M19 16h26M32 11v12M18 22c3 0 6-2 6-6M46 22c-3 0-6-2-6-6"
        fill="none"
        stroke="var(--cc-pigment-ochre)"
      />
      <circle cx="32" cy="13.5" r="1.2" fill="var(--cc-pigment-ochre)" />
    </g>
  ),

  'golf-ball': () => (
    <g {...STROKE_PROPS}>
      <path
        d="M27 42h10l-3 5v8h-4v-8l-3-5Z"
        fill="var(--cc-pigment-cinnabar)"
      />
      <circle cx="32" cy="25" r="15" fill="var(--cc-surface-subtle)" />
      <circle cx="26" cy="20" r="1" fill="var(--cc-muted)" stroke="none" />
      <circle cx="32" cy="18" r="1" fill="var(--cc-muted)" stroke="none" />
      <circle cx="38" cy="21" r="1" fill="var(--cc-muted)" stroke="none" />
      <circle cx="24" cy="26" r="1" fill="var(--cc-muted)" stroke="none" />
      <circle cx="30" cy="25" r="1" fill="var(--cc-muted)" stroke="none" />
      <circle cx="36" cy="27" r="1" fill="var(--cc-muted)" stroke="none" />
      <circle cx="29" cy="31" r="1" fill="var(--cc-muted)" stroke="none" />
      <circle cx="35" cy="33" r="1" fill="var(--cc-muted)" stroke="none" />
    </g>
  ),

  'wine-bottle': () => (
    <g {...STROKE_PROPS}>
      <rect
        x="28"
        y="9"
        width="8"
        height="8"
        rx="1"
        fill="var(--cc-pigment-cinnabar)"
      />
      <path
        d="M28 17h8v5c0 3 6 5 6 11v19a2 2 0 0 1-2 2H24a2 2 0 0 1-2-2V33c0-6 6-8 6-11v-5Z"
        fill="var(--cc-pigment-verdigris)"
      />
      <rect
        x="24"
        y="33"
        width="16"
        height="14"
        rx="1"
        fill="var(--cc-surface-subtle)"
      />
      <circle cx="32" cy="40" r="3" fill="var(--cc-pigment-cinnabar)" />
      <path
        d="M26 28c0-2 1.5-3.5 3-4.5"
        fill="none"
        stroke="var(--cc-surface-subtle)"
      />
    </g>
  ),

  book: () => (
    <g {...STROKE_PROPS}>
      <path
        d="M17 14a4 4 0 0 1 4-4h26v35H21a4 4 0 0 0-4 4V14Z"
        fill="var(--cc-pigment-cinnabar)"
      />
      <path
        d="M17 49a4 4 0 0 1 4-4h26v9H21a4 4 0 0 1-4-4Z"
        fill="var(--cc-surface-subtle)"
      />
      <path d="M22 49.5h22" fill="none" />
      <rect
        x="25"
        y="17"
        width="16"
        height="11"
        rx="1"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M36 45v11l3-2.5 3 2.5V45"
        fill="var(--cc-pigment-ochre)"
      />
    </g>
  ),

  headphone: () => (
    <g {...STROKE_PROPS}>
      <path
        d="M14 35v-4a18 18 0 0 1 36 0v4"
        fill="none"
        stroke="var(--cc-pigment-cobalt)"
        strokeWidth="4.5"
      />
      <path
        d="M12 35v-4a20 20 0 0 1 40 0v4"
        fill="none"
      />
      <rect
        x="11"
        y="33"
        width="9"
        height="17"
        rx="4"
        fill="var(--cc-pigment-cinnabar)"
      />
      <rect
        x="44"
        y="33"
        width="9"
        height="17"
        rx="4"
        fill="var(--cc-pigment-cinnabar)"
      />
      <path d="M16 37v9M48 37v9" fill="none" stroke="var(--cc-surface-subtle)" />
    </g>
  ),

  laptop: () => (
    <g {...STROKE_PROPS}>
      <rect
        x="14"
        y="14"
        width="36"
        height="24"
        rx="2.5"
        fill="var(--cc-pigment-slate)"
      />
      <rect
        x="17.5"
        y="17.5"
        width="29"
        height="17"
        rx="1"
        fill="var(--cc-surface-subtle)"
      />
      <rect
        x="21"
        y="22"
        width="10"
        height="8"
        rx="1"
        fill="var(--cc-pigment-verdigris)"
      />
      <path d="M35 23h8M35 27h6" fill="none" />
      <path
        d="M14 38h36l6 10a2 2 0 0 1-1.8 2.8H9.8A2 2 0 0 1 8 48l6-10Z"
        fill="var(--cc-pigment-cobalt)"
      />
      <path d="M27 45h10" fill="none" stroke="var(--cc-surface-subtle)" />
    </g>
  ),

  'sleep-moon': () => (
    <g {...STROKE_PROPS}>
      <path
        d="M36 13a18 18 0 1 0 15 28 14 14 0 0 1-15-28Z"
        fill="var(--cc-pigment-ochre)"
      />
      <path
        d="M44 14l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2 1.2-3Z"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M50 26l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z"
        fill="var(--cc-pigment-amber)"
      />
      <circle cx="15" cy="18" r="1.4" fill="var(--cc-surface-subtle)" />
    </g>
  ),

  'tree-leaf': () => (
    <g {...STROKE_PROPS}>
      <path
        d="M16 48c3-16 14-31 35-35-3 21-18 33-35 35Z"
        fill="var(--cc-pigment-verdigris)"
      />
      <path d="M12 52c3-4 8-9 32-32" fill="none" />
      <path
        d="M27 37l-1-8M34 30l-1-7M28 36l8 1M35 29l6 1"
        fill="none"
      />
    </g>
  ),

  'honey-jar': () => (
    <g {...STROKE_PROPS}>
      <path
        d="M19 23h22l3 7v18a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V30l3-7Z"
        fill="var(--cc-pigment-amber)"
      />
      <path
        d="M17 16c0-2 3-4 13-4s13 2 13 4v4c-4 2-22 2-26 0v-4Z"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M18 22h24"
        fill="none"
        stroke="var(--cc-pigment-cinnabar)"
        strokeWidth="2.2"
      />
      <path
        d="M22 33h16v10H22z"
        fill="var(--cc-pigment-ochre)"
      />
      <path d="M46 15l7-4M44 17l4 4" fill="none" />
      <ellipse
        cx="46"
        cy="17"
        rx="4"
        ry="3"
        transform="rotate(-32 46 17)"
        fill="var(--cc-pigment-ochre)"
      />
    </g>
  ),

  'milk-carton': () => (
    <g {...STROKE_PROPS}>
      <path
        d="M22 10h20l-2 7H24l-2-7Z"
        fill="var(--cc-surface-subtle)"
      />
      <path
        d="M24 17h16l5 7H19l5-7Z"
        fill="var(--cc-pigment-cobalt)"
      />
      <rect
        x="19"
        y="24"
        width="26"
        height="29"
        rx="1.5"
        fill="var(--cc-surface-subtle)"
      />
      <rect
        x="19"
        y="40"
        width="26"
        height="13"
        fill="var(--cc-pigment-cobalt)"
      />
      <path
        d="M32 28c-2.5 3.5-4 5.5-4 7.5a4 4 0 0 0 8 0c0-2-1.5-4-4-7.5Z"
        fill="var(--cc-pigment-cobalt)"
      />
    </g>
  ),
};

export function SpecimenIllustration({
  id,
  size = 64,
  className = '',
}: SpecimenIllustrationProps) {
  const renderArt = ILLUSTRATIONS[id];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {renderArt()}
    </svg>
  );
}
