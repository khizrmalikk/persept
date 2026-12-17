# Persept Design System — "Terracotta Sand"

The source of truth is `src/app/design-system.css`. This document describes it; if
the two ever disagree, the CSS wins. Tokens are plain CSS custom properties on
`:root`, so use them (`var(--paper)`, `var(--ink)`, `var(--accent)`, …) rather
than hard-coded values.

Warm bone paper, espresso ink, a burnt-terracotta accent, and an aperture
dot-field that focuses toward a point — a nod to perception. A Swiss / Neue Haas
backbone, warm and editorial rather than clinical. The Percy portal at `/dashboard`
is built on these same light tokens.

---

## Colour

### Paper / ink (light base)

| Token | Value | Use |
|---|---|---|
| `--paper` | `#f7f2ea` | warm bone page base |
| `--paper-2` | `#efe8dc` | alternate section surface |
| `--paper-3` | `#e7ddcc` | deeper surface / wells |
| `--ink` | `#17140f` | espresso near-black — headings, body |
| `--ink-soft` | `#5c554a` | secondary text |
| `--ink-faint` | `#948b7c` | muted labels, captions |
| `--line` | `rgba(23,20,15,0.13)` | hairline border |
| `--line-strong` | `rgba(23,20,15,0.28)` | emphasised hairline |
| `--line-faint` | `rgba(23,20,15,0.06)` | grid / dot lines |

### Accent (burnt terracotta)

| Token | Value | Use |
|---|---|---|
| `--accent` | `#cf5a34` | primary accent — fills, links, active state |
| `--accent-rgb` | `207, 90, 52` | for `rgba(var(--accent-rgb), …)` tints |
| `--accent-ink` | `#8f3a1f` | deep clay for small accent text on paper (legibility) |

Bright terracotta is fine as a fill or for links; for small accent **text** on
paper prefer `--accent-ink`.

### Semantic aliases

Consumed by the Tailwind `@theme` layer in `globals.css`: `--color-bg`,
`--color-surface`, `--color-card`, `--color-elevated`, `--color-text-primary`,
`--color-text-secondary`, `--color-text-muted`, `--color-primary`,
`--color-border`. Each maps to a paper/ink/accent token above.

---

## Spacing (8px grid)

Only these steps are defined — there is no `--space-5`, `-7`, etc.

| Token | rem | px |
|---|---|---|
| `--space-1` | 0.5 | 8 |
| `--space-2` | 1 | 16 |
| `--space-3` | 1.5 | 24 |
| `--space-4` | 2 | 32 |
| `--space-6` | 3 | 48 |
| `--space-8` | 4 | 64 |
| `--space-12` | 6 | 96 |
| `--space-16` | 8 | 128 |

Rough intent: component padding 16–24px, section spacing 48–64px, page gutters
96px+.

---

## Typography

### Fonts

- `--font-display` → `var(--font-neue-haas)`, then `-apple-system`,
  `BlinkMacSystemFont`, `"Segoe UI"`, sans-serif. Used for everything editorial.
- `--font-mono` → `var(--font-geist-mono)`, then `"SFMono-Regular"`, `ui-monospace`,
  monospace. Used for instrument / console micro-labels.

### Scale

| Token | rem | px |
|---|---|---|
| `--text-xs` | 0.75 | 12 |
| `--text-sm` | 0.875 | 14 |
| `--text-base` | 1 | 16 (body default) |
| `--text-lg` | 1.125 | 18 |
| `--text-xl` | 1.25 | 20 |
| `--text-2xl` | 1.5 | 24 |
| `--text-3xl` | 1.875 | 30 |
| `--text-4xl` | 2.25 | 36 |
| `--text-5xl` | 3 | 48 |
| `--text-6xl` | 3.75 | 60 |

Line-heights: `--leading-tight` 1.05, `--leading-snug` 1.2, `--leading-normal`
1.5, `--leading-relaxed` 1.65. Display headings use tight tracking (`.display` is
weight 600, `-0.038em`).

---

## Radius

| Token | Value | Use |
|---|---|---|
| `--radius-xs` | 4px | inline code, tiny chips |
| `--radius-sm` | 10px | buttons, inputs, icon tiles |
| `--radius-md` | 16px | default cards, panels |
| `--radius-lg` | 24px | large feature blocks, hero |
| `--radius-full` | 9999px | pills, dots, avatars |

---

## Shadows (warm, tinted toward the ink)

- `--shadow-sm` — `0 1px 2px rgba(23,20,15,0.05)`
- `--shadow-md` — layered soft drop (`…10px 26px -16px rgba(23,20,15,0.28)`)
- `--shadow-lg` — deeper lift for hover / elevated surfaces
- `--shadow-accent` — `0 18px 40px -22px rgba(var(--accent-rgb), 0.55)` (terracotta glow on hover)

---

## Motion

- Easing: `--ease` `cubic-bezier(0.22, 1, 0.36, 1)` (default, soft overshoot-free);
  `--ease-mono` `cubic-bezier(0.65, 0, 0.35, 1)` (symmetric, for instrument motion).
- Duration: `--dur-fast` 180ms (micro-interactions), `--dur` 320ms (default),
  `--dur-slow` 600ms (large transitions).
- Animate `transform` / `opacity`. Reduced-motion is honoured globally in
  `globals.css` (pings, waveforms and marquees still under it).

## Z-index

`--z-bg` 0, `--z-base` 1, `--z-sticky` 1100, `--z-fixed` 1200, `--z-modal` 1400.

---

## Layout helpers

- `.shell` — centred page container, `max-width: 84rem` (1344px), fluid inline
  padding `clamp(1.25rem, 4vw, 3rem)`.
- `.section` — vertical rhythm, `padding-block: clamp(4rem, 9vw, 8rem)`.
- `.rule` — a plain hairline divider; `.rule-soft` fades toward both ends.

## Background motifs (the perception / aperture idea)

- `.aperture` — a dot lattice masked by a radial gradient so density appears to
  focus toward `--ap-x` / `--ap-y` (default 50% / 42%). Painted on `::before` so
  the mask never clips real content. Tune `--ap-dot` and `--ap-gap`.
- `.aperture-quiet` — fainter, tighter dots with a top-anchored linear fade, for
  section texture.
- `.aperture-rings` — concentric terracotta "signal rings" rippling from the focal
  point, layered behind hero content.
- `.grain` — a very subtle multiply-blended paper-grain noise overlay.

---

## Type primitives

- `.mono-label` — quiet Neue Haas micro-label (12px, faint ink) for breadcrumbs,
  footer meta, captions.
- `.kicker` — the signature section eyebrow: a small terracotta glyph
  (`.kicker__glyph`) plus a warm normal-case label.
- `.figure-mark` — an oversized hairline-weight terracotta numeral used as a
  section marker.
- `.display` — the headline primitive (Neue Haas 600, tight tracking, balanced
  wrap). `.display-light` is an airy weight-300 counterpoint; `.accent` tints an
  emphasis word with `--accent-ink`.

## Components

- `.btn` — primary action: solid `--ink` pill, label in `--paper`; hover flips to
  terracotta fill, lifts 2px, gains `--shadow-accent`.
- `.btn-ghost` — outline pill on transparent; hover darkens the border + faint wash.
- `.card` (alias `.lab-card`) — soft warm surface, faint border, `--shadow-md`;
  hover lifts 4px to `--shadow-lg` with a terracotta border tint.
- `.chip` — small rounded tag on `--paper-3`.
- `.icon-tile` — rounded accent-tinted tile at the head of feature cards.
- `.link-underline` — link with an underline that wipes in on hover.
- `.ticked` — large rounded feature block with a faint aperture-ring watermark
  bleeding from the top-right.
- `.stat-ring` — a partial accent ring framing a headline statistic.

## Operational-console echoes

Restrained nods to the product dashboard so the marketing site reads as
"operational AI" without becoming an admin panel:

- `.console-label` — uppercase mono micro-label led by a terracotta `//`.
- `.ticked-corners` — four faint clay crop-marks bracketing a positioned box.
- `.live-dot` — a small pulsing status dot (accent, with a ping ring).
- `.meter` — a thin capacity bar; set fill with `--v` (0–100).
- `.kv` — a definition-list spec grid: mono key, ink value, hairline rows.
- `.wave-bar`, `.marquee-track`, `.cursor-blink` — small animated accents
  (equaliser bars, a capability ticker, a blinking cursor).

## Dark panel

`.panel-dark` — an inverted near-black surface (`#16150f`, text `#ece7db`) for
emphasis blocks and embedded product-UI mock-ups.

---

## Theme scopes

Wrap a subtree to re-map the tokens; the whole system re-themes in place.

### `.theme-gyst` — GYST's golden-yellow brand

Near-black ink on warm paper with `--accent` `#fdc91b`. Yellow is used as
**fill / highlight only**; text legibility is carried by ink and `--accent-ink`
`#8a6400` (dark amber). On yellow fills, text is near-black, not white. Inside a
`.panel-dark`, the pure yellow is restored for large numerals.

### `.theme-dark` — the command-deck palette

Near-black page (`--paper` `#060609`) with a vivid green accent (`--accent`
`#4ade80`, small-text `--accent-ink` `#86efac`), inverted lines and heavier
shadows. Mirrors the dashboard surface so the marketing landing and the product
read as one. Primary `.btn` becomes a green fill with near-black text.

---

Maintained alongside `src/app/design-system.css`. When you add or change a token
there, update this file in the same commit.
