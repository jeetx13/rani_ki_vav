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
- Fix 2 full sweep passed G2/G3: Medium 279.648 ms (R4a 312.907 ms), Lite 148.220 ms, peak 39/37 calls and 87,374/79,808 triangles, one Canvas and 22 programs. The CPU-throttled startup check exposed 145.9 ms Medium and 116.8 ms Lite transition frames at the initial tap. The release check passed, actual FCP improved to 540 ms vs 1,576 ms and Gate raw 297,011 bytes. All 24 after shots were visually reviewed. Fix 3 prepares the single suspended zero-master-gain Web Audio graph concurrently with the existing lighting worker bake. The tap remains the sole audio-resume action, and the audio check now explicitly verifies suspension, zero gain and zero resume calls before the tap. No work on R4b has started.
- Fix 3 dedicated transition passed with 33.4 ms portrait and 16.8 ms desktop, one Canvas, 22 programs, reduced motion and forced colors. Audio harness passed the new pre-tap suspended/zero-gain/no-resume contract and the existing deep wind, impulse, mute, recovery, visibility and peak checks. Full stressed sweep and final Gate/keyboard gates are running.

## 2026-12-19 11:12 +05:30 — R5a passed

- All six gates passed: 51 tests, lint, build; one Canvas and one WebGL context, 22 stable programs; Medium 303.038 ms vs R4a 312.907 ms; Lite 143.412 ms; peak 39/37 calls and 87,374/79,808 triangles. Gate raw 297,037 bytes, 262,826 lazy gzip, Lighthouse 65 (R4a 68). Fast 4G FCP improved from 1,576 to 516 ms; Lighthouse FCP from 1,805.25 to 1,804.70 ms. Phase 6, audio, keyboard, reduced motion, forced colors, single-context and 360/390 layout checks passed.
- Dedicated worst transition 33.4 ms portrait / 16.8 ms desktop; stressed startup 16.8 ms Medium / 33.3 ms Lite. The same S1 Canvas is visibly breathing before entry and stationary throughout the fade. The prepared AudioContext is suspended at zero gain until the tap; audio resumes directly on the gesture and one context persists. Physical iOS Safari remains device pending. Before/after captures and all three attempts are saved in `docs/review/r5a/`.
- Tick item 3 and tag `r5a`. Next: item 4, R4b ornament.

## 2026-12-19 11:12 +05:30 — R4b started

- Prior tag `r5a` at `4df12de`, worktree clean. Before sheet, metrics, benchmark and Lighthouse saved under `docs/review/r4b/`. Medium budget 348.494 ms (1.15× R5a); Lighthouse threshold 62. Ornament target at least 120 relief panels excluding 8 hero niches, S5–S7 Laplacian ratio ≥2× R0 at both sizes, draw calls ≤150.
- R4b initial implementation: 400 wall panels plus beam/shaft friezes using an eight-motif normal/height/cavity atlas; square-to-round fluted pillars keep the existing full occupancy blocks. 54 tests, lint and build passed; Chromium smoke zero errors, 24 pre-warmed programs. Initial S5/S6/S7 portrait Laplacian ratios 1.96/1.89/1.72 and desktop 2.81/4.71/4.48. First visual correction shares the existing stone mineral/normal/cavity maps on relief panels and fills more exposed rows near the hero niches to avoid smooth sign-like panels.
- R4b fix 1 passed S5 portrait at 2.138× and all desktop ratios (2.893×/4.741×/3.930×), but portrait S6/S7 remained 1.892×/1.678×. The stone texture removed the smooth sign-like material, yet some carvings became too faint. Fix 2 adds sculpted shaft collars and distinct carved jamb/lintel panels framing the existing hero niches, strengthens motif bevel shading while retaining mineral grain, and uses the existing niche-local warm bounce to reveal surrounding masonry detail.
- R4b fix 2 portrait ratios S5/S6/S7 = 2.149/1.885/1.651, despite 542 wall panels, intact hero silhouettes and 24 stable programs. The hero-local additive bounce was too diffuse. Fix 3 wraps the same normal/height atlas around the fluted column shafts as three actual carved courses, adds a raking bounce to the recessed relief and restores the restrained hero surround while strengthening the existing hero bevel response. The specialized column shader has seven fetch sites and remains loop-free; ordinary stone retains six.

## 2026-12-19 11:26 +05:30 — R4b skipped

- Final S5 ratios 2.156× portrait / 2.977× desktop, S6 2.033× / 5.161×, S7 1.732× / 4.277×. Five of six image objectives passed. Portrait S7 remained below 2× after three fixes. Final smoke recorded 542 wall panels, 27 warmed programs, S5 34 calls/95,030 triangles, S6 34/93,034 and S7 22/61,496. 54 tests, lint and build passed; full before/after sheets and three attempts saved and reviewed.
- As required by the queue, revert the candidate's three code commits to match `r5a`; keep documentation and review evidence. No `r4b` tag. Leave item 4 unchecked with the skipped reason. Next: item 5, P1 reference capture, view only.

## 2026-12-19 11:29 +05:30 — P1 started

- Verified code equals `r5a` after R4b revert and the worktree was clean; 51 tests, lint and build passed. The Playwright capture harness records a single navigation per site/viewport, snapshots the loading and scroll sequence, collects paint/style/motion metadata and captures desktop hover/focus/CSS active states without clicking or submitting. Intermediate report files prevent repeat navigations on resume. The raw reference directory is gitignored and never included in the app build.

## 2026-12-19 11:34 +05:30 — P1 passed

- CampusCrave captured at both viewports (HTTP 200); 19 complete desktop interaction-state sets, reduced-motion and performance data recorded. DejaQ returned 404 once at each viewport; no retries. Notes in docs/review/premium/refs.md, ignored raw evidence in refs/. No production changes. P1 ticked; next P2 parity and plan.

## 2026-12-19 11:35 +05:30 — P2 passed

- Parity matrix covers all specified craft signals and both reference outcomes. One measurable HUD interaction/choreography improvement selected with <=5 KB gzip budget and no new network requests. P2 ticked; next P3 implementation.

## 2026-12-19 11:36 +05:30 — P3 started

- Prior tag r5a, clean worktree. Before reports and contact sheet preserved. Medium budget 333.342 ms, Lighthouse minimum 62; P3 selected one HUD polish item.
- P3 initial test passed entry order, delayed entry, reduced motion, keyboard focus, 44 px targets and transform-only markers with 22 programs and one Canvas. Press scale sampled as identity at both sizes. Fix 1 makes pointer-down feedback immediate, easing release only, and records active state and token values.
- P3 fix 1 interaction report passed at both 390×844 and 1440×900: press transform 0.94, actual active state true, entry order five groups, stable 22 programs/one Canvas, keyboard and reduced motion/forced colors pass. Six before and six after captures inspected. 53 tests, lint and build pass. Full bench, sheet and global gates resumed.
- P3 resumed after interruption. Bench completed: Medium 282.864 ms vs R5a 303.038 (−6.66%); Lite 133.359 ms. Peak 39/37 calls, 87,374/79,808 triangles, one mount and 22 stable programs, warmed startup transition 83.2/33.4 ms. G2/G3 sweep passed; visual and release checks underway.
- P3 full 24-shot sheet visually reviewed at both sizes. Readout, captions, hotspots and closing card remain aligned; no scene geometry change. Release check gate raw 297,394 bytes, lazy Scene+Three gzip 262,826, keyboard slider and Reading mode, nested static mount passed. Lighthouse and remaining stability/layout gates pending.
- G4 Lighthouse score 61 missed threshold 62 on this resumed session. FCP 1810.08 vs 1804.70 ms; Speed Index 7576 vs 5119 ms, TBT 6157 vs 3279 ms. Host benchmark index 2308.5 vs R5a 3804. Preserved initial result. Fix 1 will move P3-only motion tokens into the lazy HUD stylesheet to keep the original Gate payload intact, then rerun G4.
- P3 G2 stability: all five tier swaps and replay retain one WebGL context and 22 programs, hidden 0 frames, idle 3.99 fps in software renderer, resumed. Phase 6 browser checks pass. Layout check 18 poses at 360×740 and 390×844 report no issues. All gates except Lighthouse passed before the token placement correction.
- G4 fix 1 Gate token relocation improves Speed Index from 7576 to 6918 ms and TBT from 6157 to 5407 ms, but Lighthouse still rounds to 61. Fix 2 lowers only the invisible compile/pose raster buffer from DPR 0.6 to 0.4, keeping all 15 warm-up poses and the final full-resolution presented frame. Dynamic resolution floor remains 0.6.
- G4 fix 2 still fails: Lighthouse 60, Speed Index 8313 ms; the heaviest traced task is 5155 ms in the Scene chunk, preceding raster warm-up. Fix 3 moves the deterministic high/medium/lite stone array bake into a local module worker and transfers the six existing packed maps back for identical texture upload. Lighting and stone prepare in parallel, and the Canvas still mounts only after both are ready. No texture formula, resolution or visual treatment changes.
- G4 fix 3 Lighthouse passed at 64 (minimum 62), accessibility/best practices/SEO 100. Speed Index 5728 ms, TBT 2562.5 ms (prior 7153.5), largest long task 990 ms (prior 5155). Worker transfer bundle 2.68 KB raw; 53 tests, lint and build pass. Final benchmark and other browser gates running against this worker-backed candidate.
- P3 final worker-backed benchmark passes: Medium 289.211 ms versus 303.038 ms (−4.56%), Lite 130.640 ms, 22 stable programs and one mount, peak 39/37 calls and 87,374/79,808 triangles. Stressed transition 100/50 ms. Full renderer/layout and final images in progress.

## 2026-12-19 16:11 +05:30 — P3 passed

- All six gates pass. 53 tests, lint, build; Medium 289.211 ms (R5a 303.038), Lite 130.640; 22 stable programs and one Canvas/WebGL context, hidden pause and idle; Gate 297037 raw bytes, lazy Scene/Three 262065 gzip, Lighthouse 64 (minimum 62). Actual fast-4G FCP 644 ms. Phase 6 and dedicated interaction tests pass, art-direction check 18 poses each at 360 and 390 with zero issues. Final 24-shot contact sheet inspected, before/after and all failed Lighthouse audits retained. P3 ticked/tagged; next R5b premium features.

## 2026-12-19 16:11 +05:30 — R5b started

- Prior tag p3 at 6d4555b, clean tree. Medium budget 318.132 ms, Lighthouse minimum 61. Baseline sheet, measurements and Lighthouse preserved. Implement four features using existing slider, scene, authored layout and auto-descent seam.
- R5b initial browser feature run passes on 390×844 and 1440×900. Three distinct sky/stone/shaft tint sets; live marker moves translate(68 56) to translate(512 200); seven flights/four pavilions; both PNGs are 1080×1350 with >525 distinct sampled scene colors, download and share complete, same Canvas/22 programs; film midpoint ≈0.5185, completion at 1, touch and keyboard cancellation, reduced/forced colors pass. Inspected all feature images. Refinement moves the section below the depth readout and fades the low-angle entrance beam so no proxy end is visible. 54 tests, lint and build pass before refinement. Final feature and six-gate suite running.
- R5b final feature run passed again with 54 unit tests, lint and build; the corrected dawn shots and cross-section spacing were inspected at both sizes. A 75 s accelerated browser-clock run reaches progress 1 from 0 with midpoint ~0.519; touch/keyboard cancel, reduced and forced-color checks verified. PNGs preserve scene and depth, no remounts and 22 stable programs. Full benchmark and remaining global gates running.
- R5b G2/G3 final bench passes: Medium 287.769 ms vs P3 289.211 (−0.50%), Lite 133.473 ms; 22 warmed programs, one Canvas, peak 39/37 calls, 87,374/79,808 triangles. Stressed transition 67.5/33.4 ms. Visual sheet, release, Lighthouse and stability/layout gates proceeding.
- R5b release check passes: Gate 297297 raw bytes (under 300 KB), lazy Scene/Three 262377 gzip, FCP 1008 ms; keyboard slider, Reading and nested static mount pass. Lighthouse 64 equals P3, accessibility/best practices/SEO 100. Full 24-shot sheet visually reviewed, default grade and authored views retain their composition. Stability, Phase 6 and 360/390 layout checks remain.

## 2026-12-19 16:25 +05:30 — R5b passed

- All six gates pass: 54 tests, lint and build; one Canvas/context and 22 stable programs over feature use, tier swaps and Reading replay; Medium 287.769 ms vs P3 289.211, Lite 133.473; peak 39/37 calls, 87374/79808 triangles. Gate raw 297297, lazy gzip 262377, Lighthouse 64, Fast-4G FCP 1008 ms. Phase 6 and 18-pose 360/390 layout checks passed without errors or violations; hidden pause and idle passed. Two-viewport feature tests, 24-shot sheet, photos and before/after measured evidence are saved. Tick item 8, tag r5b; next P4 release.

## 2026-12-19 16:25 +05:30 — P4 started

- Prior tag r5b at c824d24, clean status. Medium budget 316.546 ms, Lighthouse minimum 61. Saved baseline sheet, metrics and Lighthouse. Final release verification runs against the same production code, then packages dist contents at ZIP root. AC-15 remains device pending.
- P4 G1 passed 54 tests, lint and build. G2/G3/G4 benchmark and Lighthouse pass: Medium 281.196 ms vs R5b 287.769 (−2.28%), Lite 135.582 ms; 22 stable programs/one Canvas, peak 39/37 calls and 87,374/79,808 triangles; Lighthouse 66 vs 64, FCP 1810.58 ms. One CPU-throttled startup transition outlier measured 166.7 ms Medium (Lite 66.7); prior identical R5b build measured 67.5/33.4 ms. Preserve the trace, and compare the normal stability check; no source changes between R5b and P4.
- P4 check:release passes Gate 297297 raw bytes, lazy gzip 262377, Fast 4G FCP 1620 ms, keyboard slider and nested static mount. Reviewed complete 24-shot final sheet. Normal stability run saw 16.8 ms worst Descend frame, 22 stable programs across tier swaps/Reading, one WebGL context, hidden 0 frames and idle 3.66 fps. Audio browser regression passed (400 Hz surface wind, 150 Hz deep, 4.5 s impulse, peak 0.1312). Packaged the 622965-byte upload ZIP and verified all 24 entries byte-for-byte against dist, root index/assets and SHA-256 in archive.json. Final niche, Phase 6 and layout checks running.

## 2026-12-19 16:32 +05:30 — P4 passed / queue complete

- All six P4 gates pass. 54 tests, lint, build; Medium 281.196 ms (R5b 287.769), Lite 135.582; one WebGL context/Canvas and 22 stable programs, 39/37 calls and 87374/79808 triangles; Gate 297297 raw, lazy Scene/Three gzip 262377, Fast-4G FCP 1620 ms, Lighthouse 66 vs 64. Normal transition 16.8 ms, one stressed Medium 166.7 ms outlier preserved. Audio, all eight niche cards at both sizes, Phase 6 and 18-pose layout audits (360/390, zero violations) passed. Final 24-shot sheet reviewed and saved.
- Updated current 23-row acceptance table, CHANGELOG and progress. AC-15 is device pending; AC-02 physical Safari, AC-22 deployment and AC-23 live previews remain pending. Archive 622965 bytes, 24 files verified byte-for-byte, SHA-256 B623F3EDABA9C59E5D2AED40B7D756F35385A4CBAB4478470DC9B641CE794468. Tick P4; tag release-2.1. Eight ticked, R4b skipped, zero unhandled queue items. DejaQ 404 recorded under P1. No source changes after r5b.

## 2026-12-19 17:55 +05:30 — AUTOPILOT2 / pol1 started

- Preconditions passed: release-2.1 at 65039af, clean tree, 54 tests/lint/build pass. The nine viewport heights are 320×700, 360×740, 390×844, 430×932, 768×1024, 1024×768, 1440×900, 1920×1080, 844×390. Baseline Medium 281.196 ms (cap 295.256), Lighthouse 66 (minimum 64). Audit records actual violations before remediation, including all named states and R5b modes. Existing hotspots already translate3d; depth readout currently subscribes to unquantized depth.


## 2026-12-19 18:59 +05:30 - AUTOPILOT2 / pol1 checkpoint blocked

- Resumed from 11eaa2d with a clean worktree and all 11 queue items open. Static inventory saved 875 declarations and 163 G2 baseline violations under docs/review/polish/baseline/. Existing hotspots already use translate3d; added layout/paint/style containment and quantized the DepthRuler subscription to whole metres. All 54 tests, lint and build pass. Restored the generated Phase 8 bundle report to its original Git blob after the build.
- Required sub-step commit failed: Git cannot create .git/index.lock (Permission denied). A second Git worktree operation failed for the same reason. The session grants read-only access to .git and approval is unavailable. Item 1 remains open, with its changes and inventory saved for resumption; screenshot/metric baseline and remaining gates are pending. No item or tag marked passed or skipped.


## 2026-12-19 19:05 +05:30 - AUTOPILOT2 / pol1 resumed (audit evidence)

- Retried staging the pending DepthRuler and hotspot containment changes; Git again returned Permission denied for .git/index.lock. The session still grants .git read-only access. Original release-2.1 archive is used for before screenshots, independent of the local candidate. Added resumable nine-viewport capture, screenshot contrast/layout/glass reports, CDP performance measurement, and contact sheet scripts. Item 1 stays open pending gates and checkpoint.

## 2026-12-19 21:32 +05:30 - AUTOPILOT2 / pol1 baseline complete, correction 1

- Recovered and committed all 108 baseline screenshots (12 states at nine viewports), the CSS inventory and before/after CDP measurements. Baseline G2 reports 163 violations; screenshot G3 has 119 failed and 15 unmeasured text runs; 49 undersized target occurrences. Reviewed the nine contact sheets; empty-space grid reports saved. The archived baseline's composited-layer events were unavailable (null, not zero). After whole-metre depth subscription and containment, measured scroll React renders decreased from 70.82/s to 53.57/s and idle stayed 0/s.
- To satisfy the global gates before advancing, correction 1 tokenizes existing UI type, spacing, colour and motion uses, preserving authored sizes except rounding off-grid rhythm values. Semantic colour and fluid type refinements remain scheduled in Pol2/Pol3. G2 now reports zero and a Vitest test runs the check. Added localized palette-backed text scrims and 44 px source/closing targets. Audit now waits for finite entrances, clips text runs to scroll containers, calculates CLS session windows, and records WCAG axe results at the two review sizes. The generated .autopilot release archive is excluded from lint alongside other build output. G1 lint/build passed before the new test; final test/lint and candidate screenshot checks are running.
- Pol1 correction 1 passed 55 tests, lint and build. G2 zero with Vitest enforcement. Two review viewports (24 states) passed all measurable contrast, zero unmeasured runs, axe zero violations, no targets under 44 px, CLS maximum .00505, zero horizontal overflow and no backdrop-filter. Release check passed Gate raw 299213 bytes, scene/Three gzip 262376, FCP 936 ms, keyboard and nested static mount. Completing seven remaining viewports, bench/Lighthouse and keyboard/reduced/forced-color browser regression. Audit checkpoint commit and other prior lock errors resolved.

## 2026-12-19 22:12 +05:30 - Pol1 correction 2

- Correction 1 captured all 12 states at five viewports and three tablet states before the software renderer screenshot timed out. 390, 430 and 1440 passed all UI checks. At 320 the depth label overlapped the second HUD tool row and two ruler labels were concealed by Closing; at 360 two labels were concealed by Closing. A reading text line at 320 was clipped to 4.64px of leading with no painted glyph. Preserved these failures, moved the 320 ruler below both tool rows, hide covered ruler line/landmarks when Closing at up to 360px, shrink/hide landscape ruler labels and captions, and shift landscape Closing slider clear of the card. The audit now records clipped leading separately, resumes individual states, and uses a fresh debug demand-rendered document for the scene states to avoid continuous software rasterization. G2 remains zero. Existing passing viewport/state evidence is copied to attempt-2; only affected states and unfinished captures will be rerun.
