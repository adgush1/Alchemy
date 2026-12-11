# DESIGN.md — Concoct Visual System

## Visual World
**Archival Apothecary Monograph × Precision Lab Instrument**
- **Light Mode (Default):** Warm archival parchment (`oklch(96.5% 0.012 85)`), elevated linen specimen sheet (`oklch(98.6% 0.007 85)`), botanical deep teal primary action (`oklch(38% 0.075 182)`), and burnt copper interactive calipers (`oklch(56% 0.145 38)`). Inspired by *Farflung*'s warm editorial print cartography.
- **Dark Mode (Obsidian Lab):** Explicitly composed dark slate-obsidian canvas (`oklch(15% 0.014 250)`), elevated vessel stage (`oklch(20% 0.016 250)`), luminous sea-glass teal action (`oklch(68% 0.12 180)`), and warm copper accent (`oklch(72% 0.14 42)`). Inspired by *Size It Up* and *Krillion*.

## Typography
- **Display Serif:** `Fraunces` (`500`, `600`, italic `500`). Never apply negative letter-spacing to serif display headings.
- **UI Sans:** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`).
- **Measurement Mono:** `JetBrains Mono` (`400`, `500`, `600`) strictly for percentages, tick graduations, deltas, edition numbers, and countdowns, always paired with `font-variant-numeric: lining-nums tabular-nums`.

## Surface & Craft Rules
1. **No kickers/eyebrows** above headings.
2. **No emojis in UI chrome** (use `lucide-react` at `strokeWidth={1.75}` and custom SVGs).
3. **Mineral & Botanical Pigment Palette** (6 harmonious OKLCH fills + distinct SVG texture overlays so color is never the sole encoding):
   - `ochre`, `cobalt`, `verdigris`, `cinnabar`, `plum`, `amber`, `slate`
4. **Concentric Geometry:** Outer cards `18px`, inner wells `12px`, pills/buttons `9999px` or `10px`, badges `6px`.
5. **Motion Contract:** `.ui-press`, `.ui-card-lift` (fine-pointer gated), `.ui-stagger-item`, and `requestAnimationFrame` spring-damper meniscus physics on drag (`prefers-reduced-motion: reduce` disables wave motion and spatial travel cleanly).
