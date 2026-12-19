# Release 2.1 — Acceptance and review

The static package is produced from the verified R5b source. The current release retains the PRD camera and depth path, authored content, reading fallback and synthesized audio. This table supersedes the historical [Phase 8 acceptance table](phase-8.md).

| AC | Result | Evidence |
| --- | --- | --- |
| AC-01 | PASS | Prerendered Gate, JavaScript-disabled first paint and deferred scene verified by `check:release`. |
| AC-02 | device pending | Chromium gesture, suspended silent graph, recovery and visibility are tested. Physical iOS Safari unlock and Silent Mode are still unverified. |
| AC-03 | PASS | Authored path and clearance unit tests, historical 401-position route sweep, current 120-sample route bench and native film traversal. |
| AC-04 | PASS | Depth tests, tank/shaft landmarks and maximum-depth share export. R5b live section uses quarter-metre camera coordinates. |
| AC-05 | PASS | Final S1–S12 sheets, geometry tests, seven flights, four pavilions, plateau, tank, shaft and brackets. |
| AC-06 | PASS | Lite bench has zero dust points and stays within 120k triangles. Initial Lite creation disables AA, later tier swaps preserve the existing Canvas; Lite uses simpler water and skips postprocessing. |
| AC-07 | PASS | Keyboard range input, five baked sun-visibility volumes, all eight niche mappings, and three distinct illustrative colour grades verified. |
| AC-08 | PASS | Eight interactive niches, Escape dismissal, sources navigation, scroll and focus restoration at both viewports. |
| AC-09 | PASS | Keyboard Tab order, focus outline, slider arrows, reduced-motion and forced-colors interaction checks. R5b features also have keyboard paths. |
| AC-10 | PASS | PRD approved copy and facts plus the explicitly requested queue UI labels; banned-claim content-lint passes. |
| AC-11 | PASS | UNESCO World Heritage Centre and Wikipedia credits in Sources and Reading mode. |
| AC-12 | PASS | Depth-dependent synthesized audio, wind, room tone, water, reverb and bounded mute/recovery verified by unit and Chromium audio tests. |
| AC-13 | PASS | The original share card produces an actual 1080×1350 PNG with 25 m maximum reached. Photo mode separately exports current scene/depth. |
| AC-14 | PASS — browser contract | Chromium validates files handed to Web Share and downloads real PNG fallbacks, with manual link selection if clipboard access fails. The native OS share UI is device pending. |
| AC-15 | device pending | SwiftShader is a relative measurement. Real Android and GPU-accelerated desktop reports from `?perf=1` with **Copy report** are still required to establish the 30/60 fps targets. |
| AC-16 | PASS | Gate FCP under 2 s on the throttled Fast 4G release check. |
| AC-17 | PASS | 360 px and 390 px layout sweeps, full software renderer route and interaction checks. |
| AC-18 | PASS | 140×64 px badge keep-out and 44 px targets checked at 18 poses and two portrait widths. |
| AC-19 | PASS | Reduced-motion stepped stills, live slider, no animated Gate or HUD entry, Auto and Film disabled. |
| AC-20 | PASS | WebGL2 failure, renderer failure and context loss expose Reading mode. |
| AC-21 | PASS | Five acts, all eleven captions, eight niches, nine public fact notes and source credits in Reading mode. |
| AC-22 | deployment pending | Static upload archive prepared locally; authenticated Embarko upload and retention are still pending. |
| AC-23 | live preview pending | Local canonical and social tags plus 1200×630 generated social PNG verified. Live social preview requires deployment. |

R4b is skipped under the queue failure policy. Its third correction achieved 1.732× R0 portrait S7 Laplacian variance, below the 2× threshold. The original scene remains intact and the review is preserved in [R4b](r4b.md). DejaQ returned HTTP 404 during its scheduled reference capture and was documented in [P1](premium/refs.md).
