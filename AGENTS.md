# AGENTS.md: Rani ki Vav (Embarko Student Challenge entry)

## What this is
A cinematic, scroll-driven 3D web experience of Rani ki Vav (Patan, Gujarat), deployed as a static site on Embarko.
Spec: docs/PRD.md. Art direction: docs/ART_DIRECTION.md. Progress: docs/PROGRESS.md.
Autopilot queues (only when told to run them): docs/AUTOPILOT.md, docs/AUTOPILOT2.md. Autopilot log: docs/AUTOPILOT_LOG.md.
Third-party textures (if any): docs/ASSETS.md.

## Read order at the start of every session
1. AGENTS.md  2. docs/PROGRESS.md  3. the autopilot file named in the prompt (if any)  4. the PRD sections the task names  5. docs/ART_DIRECTION.md

## Identity (never violate)
A quiet, reverent film you control with your thumb. Light is the protagonist.
"Premium" here means restraint and craft. Never add mascots, chatbots, popups, banners, e-commerce patterns, confetti, autoplay video, or scroll hijacking.

## Non-negotiables
- Static site only: no server, no env vars, no API keys, no analytics, no runtime third-party requests (fonts are bundled).
- No external image, video, audio or 3D-model files. Everything is procedural and all sound is synthesized with Web Audio.
  Single exception: CC0 PBR textures listed in docs/ASSETS.md (source URL and licence per file), credited in the Sources drawer.
- Facts only from PRD section 11. Copy only from PRD section 10 (new UI strings go in content/copy.ts and must pass the content-lint test). A unit test must fail if banned claims appear.
- Stack: Vite + React 18 + TypeScript (strict), three, @react-three/fiber, drei, @react-three/postprocessing, Zustand. Plain CSS with design tokens. No Tailwind or UI libraries.
- The canvas has pointer-events:none. Scroll is native. No OrbitControls; the camera follows the authored path only.
- Never ask the user questions mid-task. If something is unspecified, choose the simplest option consistent with the PRD and log it under "Decisions" in docs/PROGRESS.md.
- Never copy code, layout, text, assets or distinctive interactions from any website or repository. Study principles only. Use official docs (three.js, R3F, drei, MDN, web.dev) for technique.

## Performance rules
- Never create a second WebGL context or remount the Canvas after first mount. Quality changes use pixel ratio and pre-compiled material swaps only.
- No shader compilation after warm-up. Warm-up completes before Descend is enabled.
- Fragment shaders: no loops and no fbm or noise in the stone shader; heavy noise is baked to textures at load. Stone fragment budget: at most 8 texture fetches.
- Idle (no scroll, slider, hover or auto for 1.5 s): render at most 30 fps. Hidden tab: pause.
- Budgets: under 150 draw calls; under 250k triangles on Medium and 120k on Lite; Gate path at most 300 KB; 3D chunk at most 1.5 MB gzipped.
- Animate only transform and opacity. Never animate filter, box-shadow or mix-blend-mode. No animated grain. Use will-change on at most 6 elements.
- Position moving DOM elements (hotspots, markers) with transform, never left/top. Avoid per-frame React renders; use refs and quantized values.

## Polish rules
- Colours only from tokens or palette.ts. Font sizes, spacing, durations and easings only from tokens. A test fails on off-token values.
- backdrop-filter is forbidden on any element that overlaps the canvas while the canvas is rendering. It is allowed only while the canvas is paused or throttled (niche card, Sources, Share, About open), or on elements of at most 120x120 px on desktop fine pointers. While rendering, "glass" is faux: translucent gradients, a 1 px inner highlight, a static noise tile.
- One smoothing layer for scroll: camera damping. Never stack a second one.
- Hover styles only inside @media (hover: hover) and (pointer: fine). Touch targets at least 44 px. Respect safe areas and the Embarko badge keep-out (bottom-left 140x64 px).
- Reduced-motion, keyboard and forced-colors paths must work for every feature.

## Engineering standards
- Small modules. Pure logic lives in src/lib or src/scene/*.ts with Vitest tests.
- No `any` without a comment. No dead code. No console output in the production build.
- Dev-only dependencies allowed: vitest, eslint, prettier, typescript-eslint, playwright, rollup-plugin-visualizer, pngjs, @axe-core/playwright. Nothing else new unless a task file allows it.
- Report renderer.info (draw calls, triangles) after any scene change.

## Commands
npm run dev | build | preview | test | lint | shots | bench | sheet | check:release

## Verification loop (every phase or autopilot item)
1. npm run test && npm run lint && npm run build must pass.
2. Capture the screenshots the task names (390x844 and 1440x900) using the ?debug=1&p=... harness, and look at each one.
3. Use objective checks (metrics scripts, bench numbers, Playwright tests). Do not self-score taste on a 0-5 rubric.
4. Save before/after images and numbers to docs/review/<item>/, and a short review note.
5. Commit after every sub-step; tag when the item's gates pass. Reply with a summary of at most 12 lines.

## Autopilot protocol
- The autopilot file is the source of truth. Tick items as you finish them. On "continue", resume at the first unchecked item and never redo ticked items.
- Gates failing after 3 attempts: revert that item to the previous tag, log the cause in docs/AUTOPILOT_LOG.md, mark it skipped, continue.
- Never tag an item whose gates fail. Keep the git tree clean between items.

## Do not
- Add features that are not in the PRD or an autopilot file.
- Use placeholder text, lorem ipsum, emoji icons, stock images, default three.js materials or default browser controls.
- Add dependencies, network requests or heavy effects without a documented reason.
## Persistence protocol
- Never end your turn while an autopilot file has [ ] items, unless you are cut off by a usage limit.
- Break each item into sub-steps and tick them as you go. No foreground command longer than about 4 minutes; run long jobs in the background and poll.
- Make scripts resumable. If a gate stays blocked after 3 attempts, take the minimum viable path, log the limitation, and continue.