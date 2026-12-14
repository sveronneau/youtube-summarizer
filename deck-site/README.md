# Prompt. Build. Ship. — the deck as a website

A **static, zero-dependency, bilingual (EN/FR)** website version of the *Story Arc* talk
“Prompt. Build. Ship.” (GDG Ottawa · Learn, Build & Jingle — Show & Tell · Follow-Along for Builders, 2026-12-15, Release 29, 27 slides).
Content comes from [`../DECK.md`](../DECK.md).

## Build

```powershell
node deck-site/build.mjs
```

`build.mjs` has no dependencies (Node ≥ 18). It concatenates `src/_head.html` + every
`src/sections/*.html` (sorted by number) + `src/_foot.html` into **`index.html`** and warns
about contract violations (inline `<script>`, `style=""`, `on*=` handlers, duplicate ids).
Never edit `index.html` by hand — edit the sources and rebuild.

## Preview

- **Just open `deck-site/index.html`** in a browser (works from `file://`: classic deferred
  scripts, no ES modules, no `fetch`, no network).
- Or serve the folder: `cd deck-site; python -m http.server 8000` → <http://localhost:8000>.

## Layout

```
deck-site/
  build.mjs            build script
  index.html           GENERATED
  src/_head.html       <head> (CSP, all css/js), header toolbar, slide rail, presenter HUD, <main>
  src/_foot.html       </main>, footer, keyboard-shortcuts <dialog>
  src/sections/NN-*.html   one <section class="slide"> per slide (01–27)
  img/                 speaker portrait, 7 brand logos, LinkedIn, GitHub & GDG Montréal QR PNGs
  css/  base.css (tokens, layout, chrome, presenter) · intro · diagram · ways12 · ways345 · scorecard · finale
  js/   app.js (shell behaviour) · intro · diagram · ways12 · ways345 · scorecard · finale
```

See [`CONTRACT.md`](CONTRACT.md) for the markup conventions and file ownership.

## Features

- **Bilingual**: every string (including architecture diagram labels) exists as `<span lang="en">` / `<tspan lang="en">` + `<span lang="fr">` / `<tspan lang="fr">` siblings.
  Toolbar toggle **EN+FR / EN / FR** (`html[data-lang]`); default is both on wide screens,
  otherwise the browser language. Persisted in `localStorage` (`pbs.lang`).
- **Light / dark**: `color-scheme: light dark` + `light-dark()` tokens; the theme button
  cycles **Auto → Light → Dark** by updating `<meta name="color-scheme">` (stored as
  `color-scheme`; removed when back to Auto).
- **Slide rail** (right edge) with hover/focus labels and active-slide tracking, plus a
  scroll progress bar (native scroll-driven animation, JS fallback).
- **Scroll reveal** (`.reveal`) using `animation-timeline: view()` with an
  IntersectionObserver fallback.
- **Presenter mode** (`P` or the *Present* button): one slide per screen, directional
  **view transitions** (fallback: instant swap), fullscreen, HUD with slide counter,
  elapsed timer, planned window from `data-time`/`data-dur`, ahead/behind delta
  (green / yellow / red) and a 45-minute budget line.
- **Copy buttons** for code/prompts (Async Clipboard API with a fallback and a
  `role="status"` confirmation bubble).
- **Keyboard shortcuts help** in a native modal `<dialog>` (`?`).
- Slides 01–06 (intro): animated title hero (Google-colour orbit + play button), the
  “if it works without code…” question with a hint, a wobbly menu road, an interactive
  *Why listen to me?* 3-act arc (scrubber, speaker portrait), the one-task fan-out
  divider, and the five-ways map with a **lane filter**.
- Slides 07–24 (Ways 1–5): interactive codelab mock, copyable prompts, Gemini 4 model picker,
  step-through language-aware SVG architecture diagrams, Lemonade log replay, Audio Overview
  waveform, and official brand logos from `img/`.
- Slides 25–27 (Finale): interactive scorecard, 3-question decision summary (`Prompt → Build → Ship`),
  and Thank-you slide with LinkedIn, GitHub & GDG Montréal links and QR codes (`img/qr-linkedin.png`, `img/qr-github.png`, `img/qr-gdg-montreal.png`).

## Keyboard shortcuts

| Key | Action |
|---|---|
| `P` | Presenter mode on/off |
| `→` `Space` `PageDown` | Next slide (presenter mode) |
| `←` `Shift+Space` `PageUp` | Previous slide (presenter mode) |
| `Home` / `End` | First / last slide (presenter mode) |
| `F` | Fullscreen (presenter mode) |
| `R` | Reset the timer (presenter mode) |
| `Esc` | Exit presenter mode |
| `L` | Language: EN+FR → EN → FR |
| `T` | Theme: Auto → Light → Dark |
| `?` | Shortcuts help |

Shortcuts are ignored while typing in a field, and arrow keys inside radio groups /
tab lists / `[data-keys-local]` keep their native behaviour.

## Security & privacy

- Strict CSP `<meta>`: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'`.
  No inline scripts/styles/handlers; dynamic values use `el.style.setProperty()`.
- No `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`; DOM is built with
  `createElement`/`textContent`.
- No network requests, no web fonts, no external images. `localStorage` holds only the
  language/theme preferences.

## Accessibility

Semantic landmarks, one `<h1>`, one `<h2>` per slide, real `<button>`s, visible focus,
`rem`-based fluid type (`<meta name="text-scale" content="scale">`), AA contrast tokens in
both themes, `prefers-reduced-motion` disables all animation and view transitions,
forced-colours tweaks, print stylesheet (one slide per page).

## Modern Web Guidance used

Guides retrieved with `npx -y modern-web-guidance@latest retrieve …` and applied in the shell:
`dark-mode-toggle` / `dark-mode` (meta-driven `color-scheme`, `light-dark()`),
`respect-os-text-scale` (text-scale meta, rem/clamp type, no root font-size),
`directional-navigation-transitions` (view-transition types forward/backward + fallback),
`scroll-entry-exit-effects` (view-timeline reveals + IO fallback, reduced motion),
`copy-button` (clipboard + status bubble + legacy fallback), `dialog` (native modal
`<dialog>`, `closedby="any"` + fallback, Invoker Commands + fallback, no `role="dialog"`).
Other owners list their guides in their board posts.
