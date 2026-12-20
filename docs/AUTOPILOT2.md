# AUTOPILOT 2: polish from ~8 toward 9 (resumable)



## How to run

- Unattended. Never ask me questions; log decisions in docs/PROGRESS.md and failures in docs/AUTOPILOT\_LOG.md.

- This file is the source of truth. Tick items as you finish; on "continue" resume at the first unchecked item. Commit after every sub-step.

- Read the repo before assuming file names.



## Preconditions

Tag release-2.1 exists (or the last tag from docs/AUTOPILOT.md), tests, lint and build pass, git tree clean.



## Gates (tick and tag an item only if all pass)

G1 tests, lint, build clean.

G2 token compliance: zero off-token colours, off-scale font sizes, off-grid spacing values, untokened durations or easings (scripts/check-tokens.mjs).

G3 contrast: every rendered text/background pair >= WCAG AA (body 4.5:1, large 3:1), measured on screenshots including scrims over the canvas.

G4 bench cost <= release-2.1 x 1.05; Lighthouse mobile performance >= release-2.1 - 2; Gate path <= 300 KB; 3D chunk <= 1.5 MB gz.

G5 CLS <= 0.02; no horizontal overflow at 320, 360, 390, 430, 768, 1024, 1440, 1920 and landscape 844x390.

G6 keyboard, reduced-motion, forced-colors and axe checks pass; touch targets >= 44 px.

G7 the glass rule in AGENTS.md holds (Playwright lists every element with a non-none backdrop-filter while the canvas renders: must be empty).

G8 before/after screenshots for every changed state saved to docs/review/polish/<item>/.

Failure policy: up to 3 attempts per failing gate. If still failing, revert that item to the previous tag, log the cause in docs/AUTOPILOT_LOG.md, and mark the heading [~] (skipped) instead of [ ]. Continue to the next item. Mark finished items [x].


## Queue



### [x] 1. Audit and baselines (tag pol1)

Capture every UI state (Gate, HUD at p 0, 0.2, 0.45, 0.7, 0.9, niche card, Closing, Share modal, Reading mode, Sources, About) at the 9 viewports above into docs/review/polish/baseline/. Write scripts: style-inventory.mjs (every distinct font-size, line-height, letter-spacing, colour, spacing, duration and easing in use, with counts), check-tokens.mjs (G2), contrast.mjs (G3), empty-space.mjs (8x8 grid per non-scene screen, flag 3+ adjacent low-variance cells for review). Record CDP Performance metrics (ScriptDuration, TaskDuration, LayoutCount, RecalcStyleCount per second, composited layer count) over a scripted 20 s scroll and 10 s idle at 4x CPU throttle. Report React renders per second at idle and while scrolling. Known suspects to verify: Hotspots.tsx positions with left/top (move to transform: translate3d plus contain); DepthRuler re-renders when depth changes every frame (quantize to whole metres). Fix those now.



### [~] 2. Colour system (tag pol2)

Semantic tokens on top of the palette: surface, surface-raised, text-1, text-2, text-3, accent, focus, border-1, border-2; an alpha scale (8, 16, 24, 40, 64, 80). Convert every UI colour to tokens. Fix every contrast failure with scrims or gradients, not by recolouring the scene. Keep palette.ts as the 3D source. Add color-scheme: dark and matching theme-color.



### [ ] 3. Typography and alignment (tag pol3)

- Fluid type scale from 360 to 1440 px using clamp() (Utopia-style method; ratio about 1.2 on mobile to 1.25 on desktop), tokens --step--2 to --step-6, each with line-height and letter-spacing (tight for display, tracked for caps and mono).

- text-wrap: balance for captions and headings, pretty for paragraphs; font-variant-numeric: tabular-nums for depth and HUD numbers; font-optical-sizing: auto; kerning on; hanging-punctuation where supported; measure 60-68ch for body, <= 22ch lines for captions.

- Fallback @font-face rules with size-adjust, ascent-override and descent-override so font swap causes no layout shift.

- Layout grid: margins 16 (mobile) / 24 (tablet) / 48-64 (desktop). Define column lines and align the wordmark, depth ruler, captions, cards and buttons to them. Add a ?grid=1 overlay and a script that asserts left edges match the lines within 1 px.

- Specimen test: render the current display face against two OFL alternatives (e.g. Fraunces, Instrument Serif) at real caption sizes over frames S3, S7 and S11 (mobile, with scrims) in docs/review/polish/pol3/. Switch only if clearly more legible AND each weight subset <= 40 KB AND the Gate path stays <= 300 KB; otherwise keep the current face and log why.



### [ ] 4. Spacing, density and empty space (tag pol4)

4 px base scale (--space-1 to --space-12), fluid for section gaps; one vertical rhythm. Non-scene screens must use purposeful composition: two columns at >= 900 px, max container 1100 px, optical centering for hero blocks. Resolve every empty-space.mjs flag by composition, or log it as intentional. Reading mode: sticky act navigation with jump links and progress, clearer hierarchy, content-visibility: auto on sections. Closing card and Gate: fill dead zones with aligned, useful content (quiet footer row for Sound, Quality, Reading mode), not decoration. Do not add content outside PRD copy rules.



### [ ] 5. Scroll feel and input (tag pol5)

Camera damping remains the only smoothing. Measure input-to-camera latency from a scroll event to the pose change; document it. Desktop wheel: a tiny wheelSmooth module (no library), active only for fine pointer and non-reduced-motion, that normalizes line/page deltas, clamps per-event delta, and eases scrollTo toward a target; it must not engage inside dialogs or scrollable overlays, must cancel on touch or key input, and never overshoot. Keyboard (Space, PageUp, PageDown, arrows, Home, End) must feel identical. Mobile: native scroll only, touch-action: pan-y, overscroll-behavior: none. Handle iOS toolbar collapse: debounce canvas resize for height changes under 120 px and keep the canvas at the large viewport height. Playwright test: wheel sequences produce monotonic progress with no jumps.



### [ ] 6. Mobile optimization (tag pol6)

Use Playwright device descriptors (iPhone 13/15, Pixel 7, iPad Mini) plus the 9 viewports. Safe areas on all fixed elements; thumb-zone review (primary controls reachable; Embarko badge keep-out respected); landscape-phone reflow (height < 480: hide ruler labels, shrink captions); hover rules only inside @media (hover: hover) and (pointer: fine); :active feedback; touch-action: manipulation; no accidental long-press menus on the canvas; inputs at 16 px; forced-colors and prefers-contrast: more support; web manifest with icons, apple-touch-icon, theme-color matching the Gate.



### [ ] 7. Glass and surfaces, GPU-safe (tag pol7)

Define one surface system. While the canvas renders, "glass" is faux: layered translucent gradient, 1 px inner highlight, subtle static noise tile, no backdrop-filter. Real backdrop-filter blur only when the canvas is paused or throttled (niche card, Sources, Share, About, reading transition): add a root class .canvas-idle when rendering stops; gate the blur behind it; fade the blur out before rendering resumes. Hover and press physics: spring-like CSS linear() easing, 120-220 ms, press scale 0.97, gold focus ring (static glow, not animated). Desktop cursor ring (optional, fine pointer only, one transform-only element). Static grain via a tiled PNG at low opacity, never mix-blend-mode, never animated. G7 must pass.



### [ ] 8. Motion system (tag pol8)

Duration tokens 120, 200, 320, 600, 900 ms; easing tokens out, in-out, spring (linear()). Migrate every transition and animation to tokens; lint for strays. Transform and opacity only; will-change on at most 6 elements. View Transitions for mode switches as progressive enhancement with a plain crossfade fallback. Stagger utilities for HUD and card entrances. prefers-reduced-motion parity: same content, no movement.



### [ ] 9. CPU/GPU budget pass (tag pol9)

Re-run the item 1 CDP measurements and compare. Targets (starting values, tune from baseline): idle script+task time under 5% of wall time; layout count under 5/s during scroll; style recalcs under 30/s; composited layers under 30; React renders at idle under 5/s; no full-screen blended or filtered layers; bench within +5% of release-2.1. Use contain: layout paint style on HUD parts, passive listeners, IntersectionObserver instead of scroll handlers, one rAF per frame shared across UI.



### [ ] 10. Principles study and final polish (tag pol10)

Time-box 20 minutes. Using Context7, read current docs for CSS linear() easing, text-wrap, View Transitions, scroll-driven animations, content-visibility and contain, oklch and color-mix, and fluid type methods. Browse (view-only) well-regarded craft sites for principles of type pairing, rhythm, hover physics and loading choreography: apple.com product pages, linear.app, stripe.com, vercel.com, plus the Awwwards gallery and Codrops tutorials for technique ideas. Write principles only to docs/review/polish/principles.md. Do not copy code, layout, text, assets or distinctive interactions. Apply at most 5 further refinements that fit the quiet identity; each passes all gates. No mascots, popups, banners, confetti or autoplay video.



### [ ] 11. Release (tag release-3.0)

Run test, lint, build, bench, Lighthouse, check-tokens, contrast, axe and check:release. Produce before/after contact sheets for every state, the CHANGELOG, the upload zip, and a final table of gates passed, skipped and failed.

