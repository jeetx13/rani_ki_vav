# Autopilot log

## 2026-12-18 22:30 +05:30 — AUTOPILOT.md

- Status: blocked at preflight. The selected queue, `docs/AUTOPILOT.md`, is an empty (0-byte) file. It contains no preconditions or checklist items to execute or tick.
- Repository checkpoint: HEAD and `r2` both resolve to `3821f46` (`r2`). The `r0`, `r1` and `r2` tags exist.
- Existing worktree changes: modified `AGENTS.md`; untracked `docs/AUTOPILOT.md` and `docs/AUTOPILOT2.md`. The clean-tree precondition for transitions between queue items is not currently satisfied.
- Items executed: 0. Items skipped: 0. Existing files and tags were preserved.

## 2026-12-18 22:32 +05:30 — AUTOPILOT.md resumed

- Queue populated with nine ordered, unchecked items. Baseline tag `r2` resolves to `3821f46`.
- Preflight passed: 45 Vitest tests, ESLint and the production build. The supplied AGENTS and queue files, plus this log, are checkpointed as controller inputs to establish the required clean tree before R3.
- Next item: 1. R3 baked lighting. No queue item is complete yet.

## 2026-12-18 22:41 +05:30 — R3 implementation checkpoint

- Baked occupancy and directional visibility in a worker, integrated shared R8 volume textures, and removed the analytic roof and beam shadow branches from stone. Added three lighting tests and expanded the existing review scripts for subsequent queue items.
- G1 passed: 48 tests, lint, and build. R2 Lighthouse mobile performance baseline on this machine is 68 (saved under `docs/review/r3/`). Before contact sheet, benchmark, and image metrics copied from R2.
- G2–G6 and R3 visual/performance objectives are in progress. No item ticked or tagged yet.
- Chromium smoke: Medium S3 rendered with zero console/page errors, 18 programs, 34 draw calls, 74,330 triangles, and a 359.2 ms worker bake (full High and Medium grids). Full 120-step benchmark and 24-shot sheet are running.
- R3 initial benchmark: Medium 419.402 ms vs 530.548 ms (20.95% faster, objective 30%); Lite 256.057 ms vs 278.543 ms. Both tiers have one Canvas, stable 18 programs, peak 37/35 calls, and 78,902/71,336 triangles. Worker bakes 329/222 ms. S3 desktop retains an abrupt shaft-volume exit intersection. Fix 1 trims buried raster faces while retaining solid bake occupancy and eases the shaft exit depth when the viewer is inside.
- Fix 1 build passed 48 tests, lint and build, plus clean Chromium smoke (18 programs). Desktop S3 still shows the curved edge at the open cone base; the follow-up will close the volume geometry and preserve smooth endpoint opacity. The comparable performance sweep is running.
- Fix 1 performance passed: Medium 288.310 ms (45.66% below R2), Lite 144.982 ms. Both kept 18 programs and one Canvas. Fix 2 uses closed shaft proxies and fades their contribution over the final 1.5 m near the base and 12% near the tip.
- Fix 2 S3 desktop capture has a continuous soft light gradient across the foreground (no curved hard boundary); pillar-base and side-wall contact shadows are visible. Clean browser smoke confirmed 18 programs and 213.3 ms bake. Final full benchmark, sheet, Lighthouse and accessibility checks are running.
- R3 final 120-step benchmark passed: Medium 305.296 ms (42.46% below R2), Lite 141.853 ms. One Canvas and 18 shader programs remain stable; worker bakes measured 220.3/208.8 ms; peak 37/35 calls and 79,030/71,464 triangles. The final sheet and G4/G5 browser verification are still running.
- Reviewed all 24 final S1–S12 images at both viewport sizes. S3 soft edge and corner contact passed; visible shafts, water and niche composition retained. G4 first audit failed: Lighthouse 54 vs R2 68 and Gate raw 302,336 bytes above 300,000. Deferred perf instrumentation out of the default Gate entry and wait for title fonts plus paint before downloading 3D. No visual changes in this G4 fix.
- G4 fix 1: Lighthouse reached 69 with FCP 1,808.5 ms and LCP 2,108.5 ms. The more stringent network-throttled release check still detected scene download starting before the reported first contentful paint. G4 fix 2 now waits for the actual paint entry through PerformanceObserver before scheduling scene imports; fallback remains two animation frames when the paint API is unavailable. G2 stability passed quality swaps, reading return, idle (4.66 fps in SwiftShader), hidden pause (zero frames), one context and 18 programs.
- G5 art-direction layout check passed all 18 poses at 360×740 and 390×844, with no horizontal overflow, badge overlap, target or caption violations. The older Phase 6 browser test expected Canvas disposal on entering Reading mode, which conflicts with the v2 one-Canvas rule. Updated its assertion to verify that the original Canvas persists hidden/inert and is reused on replay; lost-context fallback still must expose Reading mode.
- G4 fix 2 passed: Gate raw 299,510 bytes, compressed 173,126 bytes; lazy Scene + Three gzip 260,472 bytes; throttled FCP 1,576 ms, Scene start 1,622.7 ms. Lighthouse stayed at 69. G5 keyboard tab order, slider adjustment and nested static mount passed. The Phase 6 check found missing focus restoration after Reading-to-Gate replay; restore focus to enabled Descend and verify Tab moves to Reading mode with the expected ring.
- Replay focus check now passed, as did the reduced-motion, share, auto-cancel and context-loss steps. The final legacy renderer-error injection waited for a second context creation that v2 forbids. Updated the test injection to throw on the first actual WebGL2 request. Latest Gate check passed at 299,685 raw bytes, 173,158 compressed, 260,471 lazy gzip and Lighthouse 69.

## 2026-12-18 23:03 +05:30 — R3 passed

- G1 48 tests, lint and build passed. G2 one Canvas and one context, all 18 programs stable after warm-up, quality swaps and reading replay; hidden pause and idle passed. G3 final Medium 298.648 ms vs R2 530.548 ms (43.71% reduction); Lite 138.925 ms; unchanged pixel dimensions. Bake 219.4/212.1 ms, peak 37/35 calls and 79,030/71,464 triangles. G4 raw Gate 299,685 bytes, lazy Scene + Three 260,471 gzip bytes, Lighthouse 69 vs 68. G5 full Phase 6 and release browser checks passed, including fallback, keyboard, reduced motion; 18 poses at both mobile widths had zero layout or keep-out violations. G6 24 images and before/after reports under `docs/review/r3/`.
- R3 objectives passed: no stone loops, soft S3 gradient and corner contact shadows, bake inside 1.5 s, and >30% Medium cost reduction. `docs/review/r3.md` records the details. SwiftShader measurements are relative; device FPS remains pending.
- Tick item 1 and tag `r3`. Next: item 2, R4a environment, start frame and grade.

## 2026-12-18 23:03 +05:30 — R4a started

- Prior tag `r3` at `656cd64`; worktree clean before item. Before sheet, metrics, benchmark and Lighthouse are copied under `docs/review/r4a/`. Medium budget 328.512 ms; mobile Lighthouse threshold 66. Compare S1 luminance gap and S1/S3 hue deviation at both viewport sizes against R0.
- R4a initial smoke built and rendered 22 pre-warmed programs without errors. S1 luminance gaps passed at 0.188 portrait and 0.175 desktop, but hue ratios were 1.06/0.90 for S1 and 1.41/1.53 for S3. The first visual correction uses a bright muted aqua scattering tint, slightly cooler stone contact shadows and a baked irregular value field in place of the visible periodic earth pattern.
- R4a visual fix passed all shot objectives. S1 luminance gap 0.2001 portrait / 0.1840 desktop. S1 hue ratios 1.96/1.64 and S3 ratios 2.24/2.43 vs R0. Reviewed the 24-shot sheet: terrain texture is irregular, haze and shrub silhouettes are visible, warm masonry and cool occlusion are distinct, shaft and tank details remain. Full benchmark running.
- R4a full benchmark: Medium 312.907 ms (4.77% above R3, below its 10% cap), Lite 144.998 ms. Peak 39/37 calls and 87,374/79,808 triangles. One Canvas, 22 stable programs, full worker bakes 225/231 ms. G3 and G2 startup/sweep passed; remaining browser gates running.
- R4a G1 final passed 50 tests, lint, build. G4 release check passed at 299,685 raw and 262,709 lazy gzip bytes; FCP 1,576 ms before scene at 1,620.2 ms, Lighthouse mobile 68 vs 69. Keyboard tab-order and static nested mount passed. Waiting for stability, full Phase 6 and layout checks.

## 2026-12-18 23:12 +05:30 — R4a passed

- All six gates passed. 50 tests, lint, build; 22 stable programs and one Canvas/context across quality swaps, reading, hidden and idle; Medium 312.907 ms (+4.77% vs R3); Gate 299,685 raw bytes and 262,709 lazy gzip bytes, Lighthouse 68 vs 69. Full Phase 6 and release checks passed, both layout viewports had zero violations, and all 24 before/after images plus measured numbers are saved under `docs/review/r4a/`.
- S1 top/bottom gaps 20.01 and 18.40 percentage points, S1 hue 1.96×/1.64× R0, S3 hue 2.24×/2.43× R0. Reviewed the displaced ring, soft horizon, procedural shrubs, sky and split-tone grade. All objectives passed. Tick item 2 and tag `r4a`. Next: R5a live Gate.

## 2026-12-18 23:12 +05:30 — R5a started

- Prior tag `r4a` at `5b18638`, worktree clean at item start. Saved before measurements, sheet and Lighthouse under `docs/review/r5a/`. Medium budget 344.197 ms and Lighthouse minimum 65. R4a Lighthouse FCP 1,805.25 ms. Capturing static Gate baseline before changing its choreography.
- R5a static Gate test baseline: no live frames, stage opacity 0, transition worst 125.73 ms portrait and 16.8 ms desktop, one Canvas and 22 programs. The new Gate reveals the warmed S1 behind the static fallback over 700 ms, pre-mounts the hidden HUD, and breathes at a maximum of 12 fps while draining queued GPU work before the gesture. Keyboard and reduced-motion behavior will be tested in the same harness.
- R5a first transition check: Gate visibly breathed and retained 22 programs and one Canvas in both viewports; reduced-motion path passed. Desktop worst transition 83.4 ms passed, portrait 116.7 ms missed the 100 ms objective. Fix 1 retains actual HUD layout behind an inert opacity-zero wrapper, primes the Gate opacity layer, smooths the scrim perimeter, and records frame-by-frame transition timings for diagnosis.
- 2026-12-19 10:54 +05:30 resume: R3 and R4a remain ticked and tagged; first unchecked item is R5a. The interrupted first correction was recovered. Applied the updated design-token and forced-colors rules to the live Gate transition, added a token test, and passed 51 unit tests, lint and build.
- Fix 1 transition still failed (166.6 ms portrait, 100.1 ms desktop). Frame-level evidence shows both gaps occurred immediately after the tap, with a preceding stale animation-frame timestamp. Forced-colors and reduced-motion passed, Lighthouse 66 (threshold 65) and FCP 1,806.63 ms (R4a 1,805.25 ms). Fix 2 pre-bakes silent audio buffers without creating an AudioContext, preserves actual context creation/output on the gesture, and moves ready-only Gate CSS into the existing lazy HUD stylesheet. The instrumentation now ignores rAF timestamps before the actual click and records audio constructor and graph timing.
- Fix 2 dedicated R5a transition test passed at 100.0 ms portrait and 71.7 ms desktop; one Canvas and 22 programs, visible breathing at both sizes, reduced-motion and forced colors passed. Audio constructor took 101.1/67.9 ms; pre-baked graph creation 5.8 ms. Existing check-audio passed with zero contexts before the tap and correct surface/deep audio, peak 0.1312. Lighthouse 65 meets threshold; FCP 1,805.96 ms vs 1,805.25 ms (sub-ms delta). Full route benchmarks and remaining gates now running.
